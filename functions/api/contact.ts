/**
 * POST /api/contact — Contact Me form → Nodemailer (SMTP) → operator inbox.
 * Runs on Cloudflare Pages Functions with `nodejs_compat` (see wrangler.toml).
 *
 * Protections: same-origin check, JSON-only + size cap, server-side validation,
 * header-injection-safe fields, honeypot + minimum fill time, per-IP rate limit,
 * duplicate suppression, no auto-reply to the visitor (cannot be used as a spam relay).
 */
import nodemailer from "nodemailer";
import net from "node:net";
import tls from "node:tls";
import { normalizeContact, validateContact, escapeHtml } from "../../src/lib/validation/contact";
import { json, sameOrigin, sha256, type Env } from "./_lib/env";
import { rest } from "./_lib/supabase";

const MAX_BODY = 20_000;
const MIN_FILL_MS = 3_000;
const WINDOW_MS = 10 * 60_000;
const MAX_PER_WINDOW = 3;
const MAX_PER_DAY = 10;

// Per-isolate fallback limiter (used when the DB is not configured).
const memory = new Map<string, number[]>();
function memoryLimited(ipHash: string): boolean {
  const now = Date.now();
  const hits = (memory.get(ipHash) ?? []).filter((t) => now - t < 24 * 3600_000);
  const recent = hits.filter((t) => now - t < WINDOW_MS).length;
  if (recent >= MAX_PER_WINDOW || hits.length >= MAX_PER_DAY) return true;
  hits.push(now);
  memory.set(ipHash, hits);
  return false;
}

const REQUIRED_SMTP = ["SMTP_HOST", "SMTP_PORT", "SMTP_USER", "SMTP_PASS", "MAIL_TO"] as const;

/** Names of required SMTP vars that are missing/blank. Never returns values. */
function missingSmtpVars(env: Env): string[] {
  return REQUIRED_SMTP.filter((k) => !(env[k] ?? "").trim());
}

/** Classifies a Nodemailer error without exposing secrets. */
function classifySmtpError(err: { code?: string; responseCode?: number }): "auth" | "connection" | "other" {
  if (err.code === "EAUTH" || err.responseCode === 535 || err.responseCode === 534) return "auth";
  if (["ECONNECTION", "ETIMEDOUT", "ESOCKET", "EDNS", "ECONNREFUSED", "ECONNRESET", "ETLS"].includes(err.code ?? "")) return "connection";
  return "other";
}

/**
 * Opens the SMTP socket by hostname (Nodemailer `getSocket` option).
 * By default Nodemailer resolves the host to an IP and connects to that IP; Cloudflare's
 * production edge rejects TLS to an IP literal ("proxy request failed, cannot connect to
 * the specified address") and the STARTTLS upgrade on such a socket drops. Connecting by
 * hostname lets the runtime handle DNS and SNI. Certificate verification stays on (Node default).
 * 465: implicit TLS socket (secured). 587: plain socket; Nodemailer then upgrades with STARTTLS
 * (enforced by requireTLS).
 */
/** Identifies the deployed contact.ts revision in logs (no secrets). */
const BUILD_TAG = "contact-smtp-v3";

/**
 * Secret-free SMTP trace: stage names + elapsed ms only. Never stores hosts' credentials,
 * SMTP command arguments, message content or visitor data.
 */
type Trace = { t0: number; steps: string[] };
const mark = (tr: Trace, step: string) => { if (tr.steps.length < 40) tr.steps.push(`${step}@${Date.now() - tr.t0}`); };

/** Nodemailer logger that records only the static message template (arguments dropped). */
function traceLogger(tr: Trace) {
  const rec = (level: string) => (_meta: unknown, msg?: unknown) => mark(tr, `nm.${level}:${String(msg ?? "").replace(/%s/g, "_").slice(0, 60)}`);
  const logger = { trace: () => {}, debug: rec("d"), info: rec("i"), warn: rec("w"), error: rec("e"), fatal: rec("f"), child: () => logger };
  return logger;
}

function cloudflareSocket(tr: Trace) {
  return (
    opts: { host?: string; port?: number | string; secure?: boolean },
    cb: (err: Error | null, socketOptions?: { connection: net.Socket; secured: boolean }) => void,
  ): void => {
    mark(tr, "getSocket");
    try {
      const host = String(opts.host);
      const port = Number(opts.port);
      const secured = Boolean(opts.secure);
      const connection = secured ? tls.connect({ host, port, servername: host }) : net.connect({ host, port });
      connection.once("lookup", () => mark(tr, "sock.lookup"));
      connection.once("connect", () => mark(tr, "sock.tcpConnect"));
      if (secured) connection.once("secureConnect", () => mark(tr, "sock.tlsSecure"));
      connection.once("data", () => mark(tr, "sock.firstData"));
      connection.once("error", (e: Error & { code?: string; syscall?: string }) => mark(tr, `sock.error:${e.code ?? ""}:${e.syscall ?? ""}`));
      connection.once("close", () => mark(tr, "sock.close"));
      mark(tr, `getSocket.cb:${port}:${secured ? "tls" : "plain"}`);
      cb(null, { connection, secured });
    } catch (e) {
      mark(tr, "getSocket.throw");
      cb(e as Error);
    }
  };
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  if (!sameOrigin(request)) return json({ ok: false, message: "허용되지 않은 요청입니다." }, 403);
  if (!(request.headers.get("Content-Type") ?? "").includes("application/json")) return json({ ok: false, message: "잘못된 요청 형식입니다." }, 415);

  const raw = await request.text();
  if (raw.length > MAX_BODY) return json({ ok: false, message: "요청이 너무 큽니다." }, 413);
  let body: Record<string, unknown>;
  try {
    body = JSON.parse(raw);
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error();
  } catch {
    return json({ ok: false, message: "잘못된 요청 형식입니다." }, 400);
  }

  // Anti-bot: honeypot + minimum time on the form
  if (typeof body.website === "string" && body.website.trim() !== "") return json({ ok: false, message: "요청을 처리할 수 없습니다." }, 400);
  const elapsed = Number(body.elapsedMs);
  if (!Number.isFinite(elapsed) || elapsed < MIN_FILL_MS) return json({ ok: false, message: "입력 시간이 너무 짧습니다. 잠시 후 다시 시도해 주세요." }, 400);

  const db = env.NEXT_PUBLIC_SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY ? rest(env, env.SUPABASE_SERVICE_ROLE_KEY) : null;

  // Allowed service options come from the live DB (fallback: any non-empty value passes length checks)
  let allowed: string[] | undefined;
  if (db) {
    const r = await db<{ content: { serviceOptions?: string[] } }[]>("site_sections?key=eq.contact&select=content");
    allowed = r.data?.[0]?.content?.serviceOptions;
  }

  const input = normalizeContact(body);
  const errors = validateContact(input, allowed);
  if (Object.keys(errors).length) return json({ ok: false, message: "입력값을 확인해 주세요.", errors }, 422);

  const missing = missingSmtpVars(env);
  if (missing.length) {
    // presence only — values are never logged
    console.error("contact: SMTP config missing", JSON.stringify({ missing, MAIL_FROM: Boolean(env.MAIL_FROM), SMTP_SECURE: Boolean(env.SMTP_SECURE) }));
    return json({ ok: false, message: "메일 발송 설정이 아직 완료되지 않아 문의를 전송할 수 없습니다. 잠시 후 다시 시도해 주세요." }, 503);
  }

  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  const ipHash = await sha256(`snsnodetable:${ip}`);
  const dedupeHash = await sha256(`${input.email.toLowerCase()}|${input.message}`);

  // Rate limit + duplicate suppression
  let inquiryId: string | null = null;
  if (db) {
    const since10 = new Date(Date.now() - WINDOW_MS).toISOString();
    const since24 = new Date(Date.now() - 24 * 3600_000).toISOString();
    const [recent, daily, dup] = await Promise.all([
      db<{ id: string }[]>(`contact_inquiries?select=id&ip_hash=eq.${ipHash}&created_at=gte.${since10}`),
      db<{ id: string }[]>(`contact_inquiries?select=id&ip_hash=eq.${ipHash}&created_at=gte.${since24}`),
      db<{ id: string; status: string; created_at: string }[]>(`contact_inquiries?select=id,status,created_at&dedupe_hash=eq.${dedupeHash}&created_at=gte.${since24}&status=in.(sent,pending)`),
    ]);
    if (dup.data?.some((d) => d.status === "sent")) {
      // The same message was already delivered — do not send it twice.
      return json({ ok: true, duplicate: true, message: "이미 접수된 문의입니다." });
    }
    // a pending row younger than 2 minutes means the same message is being sent right now
    if (dup.data?.some((d) => d.status === "pending" && Date.now() - Date.parse(d.created_at) < 120_000)) return json({ ok: false, message: "동일한 문의를 전송 중입니다. 잠시 후 확인해 주세요." }, 409);
    if ((recent.data?.length ?? 0) >= MAX_PER_WINDOW || (daily.data?.length ?? 0) >= MAX_PER_DAY) {
      return json({ ok: false, message: "짧은 시간에 너무 많은 문의가 접수되었습니다. 잠시 후 다시 시도해 주세요." }, 429, { "Retry-After": "600" });
    }
    const ins = await db<{ id: string }[]>("contact_inquiries", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({ name: input.name, email: input.email, company: input.company || null, service: input.service, message: input.message, ip_hash: ipHash, dedupe_hash: dedupeHash, status: "pending" }),
    });
    inquiryId = ins.data?.[0]?.id ?? null;
  } else if (memoryLimited(ipHash)) {
    return json({ ok: false, message: "짧은 시간에 너무 많은 문의가 접수되었습니다. 잠시 후 다시 시도해 주세요." }, 429, { "Retry-After": "600" });
  }

  const port = Number(env.SMTP_PORT!.trim());
  const secure = env.SMTP_SECURE ? env.SMTP_SECURE.trim() === "true" : port === 465;
  const trace: Trace = { t0: Date.now(), steps: [] };
  const transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port,
    secure,
    requireTLS: !secure && port === 587, // force STARTTLS on the submission port
    auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
    getSocket: cloudflareSocket(trace),
    logger: traceLogger(trace),
  });

  const rows: [string, string][] = [
    ["이름", input.name],
    ["이메일", input.email],
    ["회사/브랜드", input.company || "-"],
    ["희망 서비스", input.service],
  ];
  const text = `${rows.map(([k, v]) => `${k}: ${v}`).join("\n")}\n\n[문의 내용]\n${input.message}\n`;
  const html = `<div style="font-family:sans-serif;font-size:14px;color:#141a1d">
<h2 style="margin:0 0 12px">Snsnodetable 새 문의</h2>
<table cellpadding="6" style="border-collapse:collapse">${rows.map(([k, v]) => `<tr><td style="color:#55626a">${k}</td><td><b>${escapeHtml(v)}</b></td></tr>`).join("")}</table>
<p style="margin:16px 0 6px;color:#55626a">문의 내용</p>
<div style="white-space:pre-wrap;border-left:3px solid #32e6e2;padding:8px 12px;background:#f4f7f8">${escapeHtml(input.message)}</div>
</div>`;

  try {
    await transporter.sendMail({
      from: env.MAIL_FROM || env.SMTP_USER,
      to: env.MAIL_TO,
      replyTo: { name: input.name, address: input.email },
      subject: `[Snsnodetable 문의] ${input.service} — ${input.name}`,
      text,
      html,
    });
  } catch (e) {
    const err = e as { code?: string; responseCode?: number; message?: string };
    const x = err as typeof err & { command?: string; timeoutType?: string; syscall?: string };
    console.error("contact: sendMail failed", JSON.stringify({ build: BUILD_TAG, kind: classifySmtpError(err), code: err.code, command: x.command, timeoutType: x.timeoutType, responseCode: err.responseCode, syscall: x.syscall, port, secure, ms: Date.now() - trace.t0, steps: trace.steps }));
    if (db && inquiryId) {
      await db(`contact_inquiries?id=eq.${inquiryId}`, { method: "PATCH", body: JSON.stringify({ status: "failed", error: `${err.code ?? ""} ${err.responseCode ?? ""}`.trim().slice(0, 200) }) });
    }
    return json({ ok: false, message: "메일 서버 오류로 문의를 전송하지 못했습니다. 잠시 후 다시 시도해 주세요." }, 502);
  }

  console.log("contact: sendMail ok", JSON.stringify({ build: BUILD_TAG, port, secure, ms: Date.now() - trace.t0 }));
  if (db && inquiryId) await db(`contact_inquiries?id=eq.${inquiryId}`, { method: "PATCH", body: JSON.stringify({ status: "sent" }) });
  return json({ ok: true, message: "문의가 전송되었습니다." });
};

export const onRequest: PagesFunction<Env> = async () => json({ ok: false, message: "Method Not Allowed" }, 405, { Allow: "POST" });
