import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeContact, validateContact, escapeHtml } from "../src/lib/validation/contact.ts";

const ok = { name: "홍길동", email: "user@example.com", company: "", service: "Social Mashup", message: "소셜 매시업 웹사이트 제작 문의드립니다.", consent: true };

test("valid input passes", () => {
  assert.deepEqual(validateContact(normalizeContact(ok), ["Social Mashup"]), {});
});
test("required fields and consent", () => {
  const e = validateContact(normalizeContact({}));
  assert.ok(e.name && e.email && e.service && e.message && e.consent);
});
test("email header injection is rejected", () => {
  for (const email of ["a@b.com\r\nBcc: x@y.com", "a@b.com\nCc:x@y.com", "a b@c.com", "a@@b.com", "noat"]) {
    assert.ok(validateContact(normalizeContact({ ...ok, email }), undefined).email, email);
  }
});
test("line breaks in single-line fields are rejected", () => {
  assert.ok(validateContact(normalizeContact({ ...ok, name: "a\r\nBcc: x@y.com" })).name);
  assert.ok(validateContact(normalizeContact({ ...ok, company: "x\ny" })).company);
});
test("control characters are stripped", () => {
  assert.equal(normalizeContact({ ...ok, name: "홍\u0000길\u0007동" }).name, "홍길동");
});
test("service must be in the allow-list", () => {
  assert.ok(validateContact(normalizeContact({ ...ok, service: "Hacked" }), ["Social Mashup"]).service);
});
test("message length bounds", () => {
  assert.ok(validateContact(normalizeContact({ ...ok, message: "짧음" })).message);
  assert.ok(validateContact(normalizeContact({ ...ok, message: "가".repeat(5001) })).message);
});
test("consent accepts only explicit true", () => {
  assert.ok(validateContact(normalizeContact({ ...ok, consent: "yes" })).consent);
});
test("escapeHtml neutralises markup", () => {
  assert.equal(escapeHtml(`<script>alert("x")</script>&'`), "&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;&amp;&#39;");
});
