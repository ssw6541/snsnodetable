// Scans the static build output (out/) for server-only secrets.
// Fails if any value of a server-only env var (from the environment, .dev.vars or .env*)
// or a well-known secret pattern appears in the files that are published to the browser.
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join } from "node:path";

const SERVER_ONLY = ["SUPABASE_SERVICE_ROLE_KEY", "SMTP_PASS", "SMTP_USER", "CLOUDFLARE_DEPLOY_HOOK_URL", "LOCAL_ADMIN_PASSWORD"];
const values = new Map();
for (const f of [".dev.vars", ".env.local", ".env"]) {
  if (!existsSync(f)) continue;
  for (const line of readFileSync(f, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.+?)\s*$/);
    if (m && SERVER_ONLY.includes(m[1]) && m[2].length >= 6) values.set(`${f}:${m[1]}`, m[2]);
  }
}
for (const k of SERVER_ONLY) if (process.env[k]?.length >= 6) values.set(`env:${k}`, process.env[k]);

const PATTERNS = [
  [/sb_secret_[A-Za-z0-9_-]{10,}/, "Supabase secret key"],
  [/"role"\s*:\s*"service_role"|eyJ[A-Za-z0-9_-]+\.eyJ[A-Za-z0-9_-]*c2VydmljZV9yb2xl/, "service_role JWT"],
  [/api\.cloudflare\.com\/client\/v4\/pages\/webhooks\/deploy_hooks\//, "Cloudflare Deploy Hook URL"],
  [/SMTP_PASS|SUPABASE_SERVICE_ROLE_KEY/, "server env var name"],
];

const files = [];
(function walk(d) { for (const n of readdirSync(d)) { const p = join(d, n); statSync(p).isDirectory() ? walk(p) : files.push(p); } })("out");

let bad = 0;
for (const f of files) {
  if (!/\.(html|js|json|txt|xml|css|map)$/.test(f)) continue;
  const text = readFileSync(f, "utf8");
  for (const [name, v] of values) if (text.includes(v)) { console.error(`LEAK ${name} in ${f}`); bad++; }
  for (const [re, label] of PATTERNS) if (re.test(text)) { console.error(`LEAK ${label} pattern in ${f}`); bad++; }
}
console.log(`Scanned ${files.length} files in out/ against ${values.size} secret values and ${PATTERNS.length} patterns.`);
if (bad) { console.error(`${bad} potential leak(s) found.`); process.exit(1); }
console.log("OK — no server-only secrets in the static build.");
