// Runs before `next build` (npm "prebuild"). Downloads the published landing-page content
// from Supabase into .content/site-content.json, which src/lib/content.ts reads at build time.
// Doing this outside Next.js avoids its fetch cache (.next/cache is persisted between
// Cloudflare builds and would otherwise serve stale content after an admin edit).
//
// - No Supabase env  → writes nothing; the build uses src/lib/default-content.ts.
// - Supabase env set but unreachable → exits 1 so stale/default copy is never published silently.
import { mkdirSync, rmSync, writeFileSync, existsSync, readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

// Load .env.local / .env for local builds (Cloudflare injects real env vars).
for (const f of [".env.local", ".env"]) {
  if (!existsSync(f)) continue;
  for (const line of readFileSync(f, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}

const OUT = ".content/site-content.json";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
rmSync(".content", { recursive: true, force: true });

if (!url || !key) {
  console.log("[fetch-content] Supabase env not set → using built-in default content.");
  process.exit(0);
}

// Anonymous (publishable) key: RLS returns only published rows.
const sb = createClient(url, key, { auth: { persistSession: false } });
const [settings, sections, services, projects, links] = await Promise.all([
  sb.from("site_settings").select("*").eq("id", 1).maybeSingle(),
  sb.from("site_sections").select("key, content, is_published"),
  sb.from("services").select("*").eq("is_published", true).order("sort_order"),
  sb.from("portfolio_projects").select("*").eq("is_published", true).order("sort_order"),
  sb.from("social_links").select("*").eq("is_published", true).order("sort_order"),
]);
for (const [name, r] of Object.entries({ settings, sections, services, projects, links })) {
  if (r.error) {
    console.error(`[fetch-content] Failed to load ${name}: ${r.error.message}`);
    process.exit(1);
  }
}
mkdirSync(".content", { recursive: true });
writeFileSync(OUT, JSON.stringify({
  fetchedAt: new Date().toISOString(),
  settings: settings.data, sections: sections.data, services: services.data, projects: projects.data, socialLinks: links.data,
}, null, 2));
console.log(`[fetch-content] Wrote ${OUT} (services=${services.data.length}, projects=${projects.data.length}, links=${links.data.length})`);
