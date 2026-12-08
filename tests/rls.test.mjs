// Integration tests for Supabase RLS / Storage / Auth policies.
// Requires a local stack: `npx supabase start` + `node scripts/create-admin.mjs` (see docs/SUPABASE_SETUP.md).
// Env: SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, SUPABASE_SERVICE_ROLE_KEY, LOCAL_ADMIN_EMAIL, LOCAL_ADMIN_PASSWORD, NONADMIN_EMAIL
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";

const URL = process.env.SUPABASE_URL ?? "http://127.0.0.1:54321";
const KEY = process.env.SUPABASE_PUBLISHABLE_KEY;
const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY;
const opts = { auth: { persistSession: false } };
const anon = createClient(URL, KEY, opts);
const service = createClient(URL, SERVICE, opts);
const admin = createClient(URL, KEY, opts);
const user = createClient(URL, KEY, opts);

let hiddenId;
before(async () => {
  const a = await admin.auth.signInWithPassword({ email: process.env.LOCAL_ADMIN_EMAIL, password: process.env.LOCAL_ADMIN_PASSWORD });
  assert.ifError(a.error);
  const u = await user.auth.signInWithPassword({ email: process.env.NONADMIN_EMAIL, password: process.env.LOCAL_ADMIN_PASSWORD });
  assert.ifError(u.error);
  const h = await service.from("services").insert({ title: "RLS hidden test", is_published: false, sort_order: 999 }).select("id").single();
  assert.ifError(h.error);
  hiddenId = h.data.id;
});

test("public signup is disabled", async () => {
  const { error } = await createClient(URL, KEY, opts).auth.signUp({ email: `x${Date.now()}@example.com`, password: "Password123!x" });
  assert.ok(error, "signUp should fail");
});

test("anon reads published content only", async () => {
  const { data, error } = await anon.from("services").select("id,is_published");
  assert.ifError(error);
  assert.ok(data.length >= 6);
  assert.ok(data.every((r) => r.is_published));
  assert.ok(!data.some((r) => r.id === hiddenId));
  const s = await anon.from("site_settings").select("brand_name").eq("id", 1).single();
  assert.equal(s.data.brand_name, "Snsnodetable");
});

test("anon cannot write content", async () => {
  const ins = await anon.from("services").insert({ title: "x" });
  assert.ok(ins.error);
  const upd = await anon.from("site_settings").update({ brand_name: "hacked" }).eq("id", 1).select();
  assert.equal(upd.data?.length ?? 0, 0);
  const del = await anon.from("portfolio_projects").delete().neq("id", "00000000-0000-0000-0000-000000000000").select();
  assert.equal(del.data?.length ?? 0, 0);
  const s = await anon.from("site_settings").select("brand_name").eq("id", 1).single();
  assert.equal(s.data.brand_name, "Snsnodetable");
});

test("anon cannot read or insert inquiries", async () => {
  const r = await anon.from("contact_inquiries").select("*");
  assert.ok(r.error || r.data.length === 0);
  const i = await anon.from("contact_inquiries").insert({ name: "a", email: "a@b.c", message: "x", ip_hash: "x", dedupe_hash: "x" });
  assert.ok(i.error);
});

test("signed-in non-admin cannot write", async () => {
  const upd = await user.from("site_settings").update({ brand_name: "hacked" }).eq("id", 1).select();
  assert.equal(upd.data?.length ?? 0, 0);
  const ins = await user.from("services").insert({ title: "x" });
  assert.ok(ins.error);
  const self = await user.from("admin_users").insert({ user_id: (await user.auth.getUser()).data.user.id, email: "x" });
  assert.ok(self.error, "user must not self-promote to admin");
  const up = await user.storage.from("site-assets").upload(`test/${Date.now()}.png`, new Blob(["x"], { type: "image/png" }), { contentType: "image/png" });
  assert.ok(up.error, "non-admin upload must fail");
  const hidden = await user.from("services").select("id").eq("id", hiddenId);
  assert.equal(hidden.data.length, 0);
});

test("admin can read hidden rows, write content and upload images", async () => {
  const hidden = await admin.from("services").select("id").eq("id", hiddenId);
  assert.equal(hidden.data.length, 1);
  const upd = await admin.from("services").update({ title: "RLS hidden test (edited)" }).eq("id", hiddenId).select();
  assert.equal(upd.data.length, 1);
  const set = await admin.from("site_settings").update({ tagline: "소셜 매시업 전문 웹 제작 스튜디오" }).eq("id", 1).select();
  assert.equal(set.data.length, 1);
  const path = `test/${Date.now()}.png`;
  const png = Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII="), (c) => c.charCodeAt(0));
  const up = await admin.storage.from("site-assets").upload(path, new Blob([png], { type: "image/png" }), { contentType: "image/png" });
  assert.ifError(up.error);
  const pub = await fetch(admin.storage.from("site-assets").getPublicUrl(path).data.publicUrl);
  assert.equal(pub.status, 200, "public read of uploaded image");
  const bad = await admin.storage.from("site-assets").upload(`test/${Date.now()}.html`, new Blob(["<script>"], { type: "text/html" }), { contentType: "text/html" });
  assert.ok(bad.error, "non-image mime must be rejected");
  await admin.storage.from("site-assets").remove([path]);
  const del = await admin.from("services").delete().eq("id", hiddenId).select();
  assert.equal(del.data.length, 1);
});
