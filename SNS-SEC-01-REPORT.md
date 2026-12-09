# SNS-SEC-01 — Credential leak response report

- Repository: `ssw6541/snsnodetable` (**public**: unauthenticated GitHub API returned 200)
- Problem commit: `488591f53102f081a0e9cc1e1ac1dbcd6c0351ab` ("12-08", 2026-12-08 14:44 +0900)
- Status: **Not resolved (FAIL / in progress).** It stays unresolved until the keys are revoked and Production is re-verified.
- All values in this document are masked. No actual value was printed during the investigation; only file names and key names were checked.

---

## 1. Cause of the leak

| Item | Finding |
|---|---|
| Leaked file | `.env.example` (the only one) |
| Problem commit | `488591f` (Modified `.env.example`, `docs/CLOUDFLARE_DEPLOY.md`, `docs/NODEMAILER_SETUP.md`, `functions/api/contact.ts`) |
| Additional commit | `fec1882`: the file was still tracked, so the same contents remain in this snapshot |
| Tracking removed | `dacbd48` (the file is no longer in the current HEAD tree) |
| Cause | `.gitignore` excluded `.env.*` but whitelisted the template with `!.env.example`. The real values were copied into the local `.env.example` file that was used for Cloudflare registration, and it was committed as is. |
| Contributing cause | The repo had no pre-commit secret scan. `scripts/check-secrets.mjs` only scans the build output (`out/`), not the Git staging area. |

### Keys that held values in the leaked `.env.example` (values masked)

| Key | Sensitivity | Action needed |
|---|---|---|
| `SUPABASE_SERVICE_ROLE_KEY` (legacy JWT, `eyJ…****`) | **Critical**: bypasses RLS, full DB read/write | **Revoke (disable)** |
| `SMTP_PASS` (Gmail app password, `****`) | **Critical** | **Revoke and reissue** |
| `SMTP_USER`, `MAIL_FROM`, `MAIL_TO` (`s***@gmail.com`) | Personal info (email address) | Exposure cannot be undone; note it |
| `CLOUDFLARE_DEPLOY_HOOK_URL` (`…/deploy_hooks/****`) | **High**: anyone can trigger a deploy | **Delete and recreate** |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (`sb_publishable_****`) | Public by design (already in the client bundle) | Optional rotation |
| `GOOGLE_SITE_VERIFICATION`, `NAVER_SITE_VERIFICATION`, `NEXT_PUBLIC_SITE_URL` | Public by design (in the HTML meta tags) | None |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE` | Non-sensitive | None |

## 2. Additional exposure checks (full history of `git rev-list --all` plus the working tree)

| Item | Result |
|---|---|
| Supabase JWT (`eyJ…`) | Only in `488591f` and `fec1882` `.env.example` |
| `sb_secret_` keys | **Not found** |
| Cloudflare Deploy Hook URL | Only in `488591f` and `fec1882` `.env.example` |
| Cloudflare API Token | **Not found** (the project does not use one) |
| Supabase DB password / Postgres connection string with password | **Not found** |
| Supabase JWT Secret | **Not found** (no matching key) |
| Admin credentials (`ADMIN_PASSWORD`, `LOCAL_ADMIN_PASSWORD`) | **Not found** with values |
| Gmail app password string | No match in any file other than `.env.example` |
| Ever-tracked `.env`, `.env.local`, `.env.production`, `.dev.vars`, `out/`, `.next/`, `.content/` | **Never tracked**. All are currently in `.gitignore`. |
| `wrangler.toml` | No secrets (no `[vars]`) |
| Documents and test scripts | No real values (key names only) |
| Build output `out/` | `check:secrets` OK (no server-only secrets) |

> Caveat: Git history can only be checked within this clone. The copy cached on GitHub, and any forks or clones, cannot be inspected.

## 3. Prevention (changes made)

| Change | File |
|---|---|
| Local `.env.example` values replaced with blanks (the original values are in the git-ignored local backup `.env.secrets-backup`; delete it once rotation is done) | `.env.example` (untracked) |
| `.gitignore` hardened: removed the `.env.example` whitelist (done in an earlier commit), added `*.pem`, `*.key`, `*.p12`, `supabase/.temp/`, `supabase/.branches/` and `.env.secrets-backup` | `.gitignore` |
| **Pre-commit secret scan** added: blocks staged `.env*`, `.dev.vars` and build output, and detects JWTs, `sb_secret_`, Deploy Hooks, DB URLs, private keys and secret-variable assignments. Prints only the file and rule name, never the value. | `.githooks/pre-commit` |
| Hook enabled in this clone with `git config core.hooksPath .githooks` (**each new clone must run this command once**) | local git config |

Hook verification: a fake `sb_secret_`, a fake JWT, `SMTP_PASS=` and a staged `.env.zz` were all **blocked (exit 1)**. The normal change set **passed (exit 0)**.

## 4. Key rotation compatibility (Supabase `sb_secret_` / `sb_publishable_`)

| Use | Key | Compatibility |
|---|---|---|
| Browser `createClient(url, PUBLISHABLE_KEY)` | `sb_publishable_` | Already in use; compatible |
| `scripts/fetch-content.mjs` (build) | `sb_publishable_` | Compatible |
| `scripts/create-admin.mjs` `createClient(url, SERVICE_ROLE_KEY)` | `sb_secret_` | supabase-js server-side use is the documented pattern; compatible |
| `functions/api/_lib/supabase.ts` `rest()` (contact form DB writes) | `sb_secret_` | **Changed.** Previously it also sent `Authorization: Bearer <key>`. New keys are not JWTs, and Supabase docs say to send them **in the `apikey` header only**. Now, when the key starts with `sb_` and is not paired with a user token, only `apikey` is sent. Legacy JWT keys behave as before, so the change is safe to deploy before the key swap. |
| `functions/api/deploy.ts` (admin JWT verification) | `apikey: sb_publishable_` + `Bearer <user access token>` | Unchanged (the user token is a JWT) |

- **Minimal change**: only the one file above. **The environment variable name stays `SUPABASE_SERVICE_ROLE_KEY`.** Store the new `sb_secret_…` value under that name.
- Note: `sb_secret_` keys return 401 when sent with a browser User-Agent. They are used only server-side, in Functions and scripts, so this does not affect us.

## 5. Key rotation procedure (director)

> Never enter a new key in source code or in tracked files. Register it only in Cloudflare Secrets and the local `.dev.vars`.

1. **Supabase**
   1. Dashboard → Project Settings → API Keys → create a **secret key** (`sb_secret_…`).
   2. Cloudflare Pages → snsnodetable → Settings → Variables and Secrets → **Production** → set `SUPABASE_SERVICE_ROLE_KEY` = the new `sb_secret_…` as a **Secret**, and update the local `.dev.vars` too.
   3. Redeploy (with a build that includes this fix), then confirm the contact form works.
   4. In API Keys, **disable the legacy `anon`/`service_role` keys**. Creating new keys does not revoke the old ones; the disable step is required.
      - Disabling legacy keys also invalidates the legacy anon key, so first confirm that `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` is an `sb_publishable_` key (it was).
      - JWT secret rotation: the legacy JWT secret is the only remaining risk, as a precaution. Per the Supabase leaked-key guide, review the JWT signing key rotation option (it may log out the admin).
2. **Gmail SMTP**: Google account → Security → App passwords → **delete the leaked app password** → issue a new one → register it in Cloudflare `SMTP_PASS` (Secret) and `.dev.vars`.
3. **Cloudflare Deploy Hook**: Pages → Settings → Builds → Deploy hooks → **delete the existing hook** → create a new one → register it in `CLOUDFLARE_DEPLOY_HOOK_URL` (Secret) and `.dev.vars`.
4. (Optional) Rotate the publishable key. It is public by design, so this is low priority.
5. Redeploy Production → contact form test (check that the email arrives) → admin login, content edit and deploy button test.
6. Delete the local backup `.env.secrets-backup`, which holds the old leaked values.

## 6. Git history cleanup options (**not performed; needs director approval**)

- Scope: `.env.example` in commits `488591f` and `fec1882`.
- Command (for reference; **do not run without approval**):
  `git filter-repo --path .env.example --invert-paths` → `git push --force origin main`
- Need: **revoking the keys is the essential fix.** The repository is public and has been since 2026-12-08 14:44, and GitGuardian already detected it, so assume the values have already been collected. History rewriting only reduces further exposure; it does not replace revocation.
- Side effects: every commit hash from `488591f` onward changes, and other clones must re-clone. GitHub may keep cached views and PR references, so you can ask GitHub Support for a cache purge.
- Recommended order: **revoke keys → re-verify Production → (after approval) filter-repo plus force push.**

## 7. Damage investigation

| Area | Result |
|---|---|
| Git remote | `origin/main` matches local, with no unknown authors or commits (all `ssw6541`) |
| Supabase DB, Auth, API logs | **Not checked.** There is no dashboard log access from here. |
| Cloudflare deploy history (Deploy Hook use) | **Not checked.** It must be checked in the dashboard. |
| Gmail send history | **Not checked** |

**No damage can be confirmed or ruled out.** The director should check the following for the period after 2026-12-08 14:44 +0900:
1. Supabase → Logs → API/Postgres: `service_role` requests, and DELETE/PATCH/POST on `site_sections`, `services`, `contact_inquiries`, `storage.objects` and others from unknown IPs or user agents.
2. Supabase → Auth → Users / Audit logs: any new users, password changes or admin role changes.
3. Supabase Storage: changed or deleted objects. Compare the DB content with the admin screen and the live page.
4. Cloudflare Pages → Deployments: any deployments that you did not start (Deploy Hook triggers).
5. Gmail → Sent mail, and Google account → Security → Recent activity: unfamiliar sending or logins.

## 8. Re-verification checklist (all unchecked)

- [ ] Supabase legacy `service_role` (and `anon`) keys disabled
- [ ] New `sb_secret_` registered in Cloudflare Production Secret and `.dev.vars`
- [ ] Gmail app password deleted and reissued
- [ ] Deploy Hook deleted and recreated
- [ ] Production redeployed, with the contact email actually received
- [ ] Admin login, content edit and deploy button working
- [ ] Supabase, Cloudflare and Gmail logs reviewed for damage (section 7)
- [ ] (After approval) Git history cleanup and force push
- [ ] Local `.env.secrets-backup` deleted
- [ ] GitGuardian alert marked resolved

## 9. Build and test results (local)

- `npm run typecheck` passed · `npm test` 9/9 passed · `npm run build` succeeded · `npm run check:secrets` OK
- Protected items (design, URLs, SEO, admin, DB content, Nodemailer socket code, TANUKI TABLE and TANUKI MEDIA) were not changed. Supabase changes are limited to the `rest()` header handling.
