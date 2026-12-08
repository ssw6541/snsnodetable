// Integration tests for Cloudflare Pages Functions running in local workerd:
//   npx wrangler pages dev out --port 8788   (reads .dev.vars)
//   docker run -d -p 1025:1025 -p 8025:8025 axllent/mailpit   (SMTP sink)
// Env: BASE_URL (default http://localhost:8788), MAILPIT_URL (default http://localhost:8025),
//      SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, SUPABASE_SERVICE_ROLE_KEY, LOCAL_ADMIN_EMAIL, LOCAL_ADMIN_PASSWORD, NONADMIN_EMAIL
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { createClient } from "@supabase/supabase-js";

const BASE = process.env.BASE_URL ?? "http://localhost:8788";
const MAILPIT = process.env.MAILPIT_URL ?? "http://localhost:8025";
const SB_URL = process.env.SUPABASE_URL ?? "http://127.0.0.1:54321";
const service = createClient(SB_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const runId = Date.now();

const valid = (extra = {}) => ({
  name: "테스트 고객", email: `client${runId}@example.com`, company: "Test Brand", service: "Social Mashup",
  message: `소셜 매시업 웹사이트 제작을 문의합니다. run=${runId} ${Math.random()}`, consent: true, website: "", elapsedMs: 5000, ...extra,
});
const post = (path, body, headers = {}) =>
  fetch(BASE + path, { method: "POST", headers: { "Content-Type": "application/json", Origin: BASE, ...headers }, body: typeof body === "string" ? body : JSON.stringify(body) });

// Fake Cloudflare Deploy Hook endpoint (CLOUDFLARE_DEPLOY_HOOK_URL in .dev.vars points here)
let hookHits = 0;
const hook = http.createServer((req, res) => { hookHits++; res.writeHead(200, { "Content-Type": "application/json" }); res.end('{"success":true}'); });

before(async () => {
  await new Promise((r) => hook.listen(8799, "127.0.0.1", r));
  await fetch(`${MAILPIT}/api/v1/messages`, { method: "DELETE" });
  await service.from("contact_inquiries").delete().neq("id", "00000000-0000-0000-0000-000000000000");
  await service.from("site_settings").update({ deploy_requested_at: null, deploy_request_status: null }).eq("id", 1);
});
after(() => hook.close());

test("contact: valid inquiry is delivered via Nodemailer", async () => {
  const body = valid();
  const res = await post("/api/contact", body);
  const data = await res.json();
  assert.equal(res.status, 200, JSON.stringify(data));
  assert.equal(data.ok, true);
  const list = await (await fetch(`${MAILPIT}/api/v1/messages`)).json();
  assert.equal(list.total, 1, "one mail in the SMTP sink");
  const msg = await (await fetch(`${MAILPIT}/api/v1/message/${list.messages[0].ID}`)).json();
  assert.match(msg.Subject, /Snsnodetable 문의/);
  assert.equal(msg.ReplyTo[0].Address, body.email);
  assert.equal(msg.To[0].Address, "owner@snsnodetable.test");
  assert.ok(msg.Text.includes(body.message));
  const row = await service.from("contact_inquiries").select("status").eq("email", body.email).single();
  assert.equal(row.data.status, "sent");
});

test("contact: duplicate submission is not sent twice", async () => {
  const body = valid({ message: `중복 테스트 메시지입니다 ${runId}` , email: `dup${runId}@example.com` });
  assert.equal((await post("/api/contact", body)).status, 200);
  const res = await post("/api/contact", body);
  const data = await res.json();
  assert.equal(data.duplicate, true);
  const list = await (await fetch(`${MAILPIT}/api/v1/messages`)).json();
  assert.equal(list.messages.filter((m) => m.ReplyTo?.[0]?.Address === body.email || m.Snippet.includes("중복 테스트")).length, 1);
});

test("contact: invalid input → 422 with field errors", async () => {
  const res = await post("/api/contact", valid({ email: "bad\r\nBcc: x@y.com", consent: false }));
  const data = await res.json();
  assert.equal(res.status, 422);
  assert.ok(data.errors.email && data.errors.consent);
});

test("contact: honeypot / too-fast / cross-origin / non-JSON are rejected", async () => {
  assert.equal((await post("/api/contact", valid({ website: "http://spam" }))).status, 400);
  assert.equal((await post("/api/contact", valid({ elapsedMs: 200 }))).status, 400);
  assert.equal((await post("/api/contact", valid(), { Origin: "https://evil.example" })).status, 403);
  assert.equal((await fetch(BASE + "/api/contact", { method: "POST", headers: { "Content-Type": "text/plain", Origin: BASE }, body: "x" })).status, 415);
  assert.equal((await fetch(BASE + "/api/contact")).status, 405);
});

test("contact: per-IP rate limit → 429", async () => {
  // 2 sends already happened from this IP in the previous tests; the 3rd is allowed, 4th is limited
  const third = await post("/api/contact", valid());
  assert.equal(third.status, 200);
  const fourth = await post("/api/contact", valid());
  assert.equal(fourth.status, 429);
});

test("deploy: requires a valid admin session", async () => {
  assert.equal((await post("/api/deploy", {})).status, 401);
  assert.equal((await post("/api/deploy", {}, { Authorization: "Bearer not-a-token" })).status, 401);
  const user = createClient(SB_URL, process.env.SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: false } });
  const { data } = await user.auth.signInWithPassword({ email: process.env.NONADMIN_EMAIL, password: process.env.LOCAL_ADMIN_PASSWORD });
  assert.equal((await post("/api/deploy", {}, { Authorization: `Bearer ${data.session.access_token}` })).status, 403);
  assert.equal(hookHits, 0, "hook must not be called for non-admins");
});

test("deploy: admin triggers the Deploy Hook and the request is recorded", async () => {
  const admin = createClient(SB_URL, process.env.SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: false } });
  const { data } = await admin.auth.signInWithPassword({ email: process.env.LOCAL_ADMIN_EMAIL, password: process.env.LOCAL_ADMIN_PASSWORD });
  const res = await post("/api/deploy", {}, { Authorization: `Bearer ${data.session.access_token}` });
  const body = await res.json();
  assert.equal(res.status, 200, JSON.stringify(body));
  assert.equal(hookHits, 1);
  const s = await service.from("site_settings").select("deploy_request_status, deploy_requested_at").eq("id", 1).single();
  assert.equal(s.data.deploy_request_status, "requested");
  // cooldown
  assert.equal((await post("/api/deploy", {}, { Authorization: `Bearer ${data.session.access_token}` })).status, 429);
});

test("static: SEO files and admin noindex", async () => {
  const html = await (await fetch(BASE + "/")).text();
  assert.match(html, /<title>소셜 매시업 전문 웹 제작 \| Snsnodetable<\/title>/);
  assert.match(html, /<h1[^>]*>.*소셜 매시업/s);
  assert.match(html, /rel="canonical"/);
  assert.match(html, /property="og:title"/);
  assert.match(html, /application\/ld\+json/);
  assert.match(await (await fetch(BASE + "/robots.txt")).text(), /Sitemap: .*\/sitemap\.xml/);
  assert.match(await (await fetch(BASE + "/sitemap.xml")).text(), /<loc>.*\/<\/loc>/);
  const adminRes = await fetch(BASE + "/admin/");
  assert.match(await adminRes.text(), /<meta name="robots" content="noindex, nofollow/);
  assert.equal(adminRes.headers.get("x-robots-tag"), "noindex, nofollow");
  const info = await (await fetch(BASE + "/build-info.json")).json();
  assert.ok(Date.parse(info.builtAt));
});
