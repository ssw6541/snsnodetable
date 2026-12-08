"use client";

import { useRef, useState } from "react";
import { CONTACT_LIMITS, normalizeContact, validateContact, type ContactErrors } from "@/lib/validation/contact";
import { ArrowRight } from "@/components/ui/icons";

type Status = "idle" | "sending" | "success" | "error";

const field =
  "mt-2 block w-full rounded-xs border bg-white px-4 py-3 text-[15px] text-ink outline-none transition-colors placeholder:text-muted/60 focus:border-teal-deep focus:ring-2 focus:ring-teal/30";

export default function ContactForm({ services, privacyNotice }: { services: string[]; privacyNotice: string }) {
  const [status, setStatus] = useState<Status>("idle");
  const [errors, setErrors] = useState<ContactErrors>({});
  const [serverMsg, setServerMsg] = useState("");
  const startedAt = useRef<number>(Date.now());
  const lastPayload = useRef<Record<string, unknown> | null>(null);
  const idemKey = useRef<string>("");

  async function send(payload: Record<string, unknown>) {
    setStatus("sending");
    setServerMsg("");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Idempotency-Key": idemKey.current },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; message?: string; errors?: ContactErrors };
      if (res.ok && data.ok) {
        setStatus("success");
        lastPayload.current = null;
        return;
      }
      if (data.errors) setErrors(data.errors);
      setServerMsg(data.message || `전송에 실패했습니다. (HTTP ${res.status})`);
      setStatus("error");
    } catch {
      setServerMsg("네트워크 오류로 전송하지 못했습니다. 연결 상태를 확인한 뒤 다시 시도해 주세요.");
      setStatus("error");
    }
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (status === "sending") return; // prevent double submit
    const fd = new FormData(e.currentTarget);
    const raw = Object.fromEntries(fd.entries());
    const input = normalizeContact({ ...raw, consent: fd.get("consent") === "on" });
    const errs = validateContact(input, services);
    setErrors(errs);
    if (Object.keys(errs).length) {
      setStatus("idle");
      const first = e.currentTarget.querySelector<HTMLElement>(`[name="${Object.keys(errs)[0]}"]`);
      first?.focus();
      return;
    }
    const payload = { ...input, website: String(raw.website ?? ""), elapsedMs: Date.now() - startedAt.current };
    // same content → same idempotency key (server drops duplicates)
    if (JSON.stringify(lastPayload.current && { ...lastPayload.current, elapsedMs: 0 }) !== JSON.stringify({ ...payload, elapsedMs: 0 })) {
      idemKey.current = crypto.randomUUID();
    }
    lastPayload.current = payload;
    void send(payload);
  }

  if (status === "success") {
    return (
      <div className="flex min-h-[420px] flex-col items-start justify-center bg-white p-8 sm:p-10" role="status" aria-live="polite">
        <span className="grid h-12 w-12 place-items-center rounded-sm bg-teal text-ink">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true"><path d="m5 12 5 5L20 7" /></svg>
        </span>
        <h3 className="mt-6 text-[26px] font-bold text-ink">문의가 전송되었습니다.</h3>
        <p className="mt-3 text-[16px] leading-relaxed text-muted">내용을 확인한 뒤 입력하신 이메일로 회신드리겠습니다.</p>
        <button type="button" className="btn-outline mt-8" onClick={() => { setStatus("idle"); startedAt.current = Date.now(); }}>
          새 문의 작성
        </button>
      </div>
    );
  }

  const err = (k: keyof ContactErrors) =>
    errors[k] ? <p id={`${k}-err`} className="mt-1.5 text-[13px] font-medium text-[#c0362c]">{errors[k]}</p> : null;
  const aria = (k: keyof ContactErrors) => ({ "aria-invalid": Boolean(errors[k]), "aria-describedby": errors[k] ? `${k}-err` : undefined });
  const border = (k: keyof ContactErrors) => (errors[k] ? "border-[#c0362c]" : "border-line");

  return (
    <form onSubmit={onSubmit} noValidate className="bg-white p-6 sm:p-10" aria-busy={status === "sending"}>
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block text-[14px] font-semibold text-ink">
          이름 <span className="text-teal-deep">*</span>
          <input name="name" autoComplete="name" maxLength={CONTACT_LIMITS.name} className={`${field} ${border("name")}`} placeholder="홍길동" {...aria("name")} />
          {err("name")}
        </label>
        <label className="block text-[14px] font-semibold text-ink">
          이메일 <span className="text-teal-deep">*</span>
          <input name="email" type="email" autoComplete="email" maxLength={CONTACT_LIMITS.email} className={`${field} ${border("email")}`} placeholder="you@example.com" {...aria("email")} />
          {err("email")}
        </label>
        <label className="block text-[14px] font-semibold text-ink">
          회사 또는 브랜드명 <span className="font-normal text-muted">(선택)</span>
          <input name="company" autoComplete="organization" maxLength={CONTACT_LIMITS.company} className={`${field} ${border("company")}`} {...aria("company")} />
          {err("company")}
        </label>
        <label className="block text-[14px] font-semibold text-ink">
          희망 제작 서비스 <span className="text-teal-deep">*</span>
          <select name="service" defaultValue="" className={`${field} ${border("service")} appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2212%22 height=%2212%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%2355626a%22 stroke-width=%223%22><path d=%22m6 9 6 6 6-6%22/></svg>')] bg-[length:12px] bg-[right_1rem_center] bg-no-repeat pr-10`} {...aria("service")}>
            <option value="" disabled>선택해 주세요</option>
            {services.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          {err("service")}
        </label>
      </div>
      <label className="mt-5 block text-[14px] font-semibold text-ink">
        문의 내용 <span className="text-teal-deep">*</span>
        <textarea name="message" rows={6} maxLength={CONTACT_LIMITS.message} className={`${field} ${border("message")} resize-y`} placeholder="운영 중인 SNS 채널, 만들고 싶은 웹사이트, 희망 일정 등을 알려주세요." {...aria("message")} />
        {err("message")}
      </label>

      {/* honeypot: hidden from people, tempting for bots */}
      <div className="absolute -left-[9999px] h-0 w-0 overflow-hidden" aria-hidden="true">
        <label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>

      <div className="mt-6 border border-line bg-paper-2 p-4">
        <p className="text-[13px] leading-relaxed text-muted">{privacyNotice} <a href="/privacy/" className="font-semibold text-ink underline underline-offset-2">개인정보 처리방침</a></p>
        <label className="mt-3 flex items-center gap-2.5 text-[14px] font-semibold text-ink">
          <input type="checkbox" name="consent" className="h-4.5 w-4.5 accent-[#04a8a5]" {...aria("consent")} />
          개인정보 수집 및 이용에 동의합니다. <span className="text-teal-deep">*</span>
        </label>
        {err("consent")}
      </div>

      {status === "error" && (
        <div className="mt-5 border-l-[3px] border-[#c0362c] bg-[#fdf0ef] px-4 py-3 text-[14px] text-[#8a2a22]" role="alert">
          <p className="font-semibold">전송 실패</p>
          <p className="mt-1">{serverMsg}</p>
        </div>
      )}

      <div className="mt-7 flex flex-wrap items-center gap-4">
        <button type="submit" disabled={status === "sending"} className="btn-primary-dark min-w-[180px] disabled:cursor-wait disabled:opacity-70">
          {status === "sending" ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" aria-hidden="true" /> 전송 중…
            </>
          ) : status === "error" ? (
            <>다시 시도 <ArrowRight className="arrow" /></>
          ) : (
            <>문의 보내기 <ArrowRight className="arrow" /></>
          )}
        </button>
        <p className="text-[13px] text-muted" aria-live="polite">{status === "sending" ? "메일 서버로 전송하고 있습니다." : "* 필수 입력 항목"}</p>
      </div>
    </form>
  );
}
