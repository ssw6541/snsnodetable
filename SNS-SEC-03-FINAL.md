# SNS-SEC-03 — Final security close-out report

- Repository: `ssw6541/snsnodetable` (public) · Production: `https://snsnodetable.pages.dev`
- Related reports: [SNS-SEC-01-REPORT.md](SNS-SEC-01-REPORT.md), [SNS-SEC-02-REPORT.md](SNS-SEC-02-REPORT.md)
- All credential values are masked or omitted. Verification used only status codes, booleans and hash comparisons.

## Final verdict

| Area | Verdict |
|---|---|
| Old credential revocation | **PASS** |
| New credentials working | **PASS** |
| Git history cleanup (this repository) | **PASS** |
| Prevention measures | **PASS** |
| Production recovery and regression | **PASS** |
| Production image upload | **Unverified** (confirmed only on local integration tests) |
| External service logs and unauthorized activity | **Unconfirmed**. Absence of damage cannot be concluded. |
| Old commits cached on GitHub | **Residual risk** (accessible by direct SHA; needs a GitHub Support request) |

**Close-out status: resolution of the security incident is complete; there are open items.** The credentials are fully revoked, so the residual risk of the exposed values is low. The two unconfirmed items above remain for the director to confirm.

## 1. Cause of the leak

- The real values were copied into the template file `.env.example`, and `.gitignore` explicitly allowed it with `!.env.example`. It was committed and pushed in **`488591f`** (2026-12-08 05:44:56Z / 14:44:56 KST).
- **First public exposure: 2026-12-08 05:45:02Z (14:45:02 KST)**, the GitHub push.
- Contributing cause: there was no pre-commit secret scan.

## 2. Credentials exposed

| Credential | Sensitivity |
|---|---|
| Supabase service-role JWT (legacy, HS256) | Critical |
| Gmail SMTP app password | Critical |
| Cloudflare Pages Deploy Hook URL | High |
| Gmail address (SMTP_USER, MAIL_FROM, MAIL_TO) | Personal info (exposure cannot be undone) |
| Supabase URL, publishable key, Google and Naver verification codes | Public by design |

Not found: Cloudflare API token, DB password, admin credentials, other API keys.

## 3. Evidence that old credentials are revoked

| Credential | Evidence |
|---|---|
| Service-role JWT | REST and Auth Admin return **401** "Legacy API keys are disabled" |
| HS256 signing key | Valid apikey + old JWT returns **401** on REST, Auth and Storage; JWKS only publishes `ES256`; director confirmed **HS256 Revoked** and **ECC P-256 Current** in the dashboard |
| Legacy anon key | Legacy key system disabled (indirect; the original anon value is not held) |
| Gmail app password | SMTP AUTH **EAUTH 535** |
| Deploy Hook | POST **404** |

## 4. New credentials working

- New `sb_secret`: Production read 200 (both `apikey` only and `apikey`+Bearer, compatible with `0e76f0d` → current `111f948`).
- New Gmail app password: Contact Me real send and receipt, **director PASS**.
- New Deploy Hook: direct call 200, admin "publish to live site" → live content updated, **director PASS** (first attempt was a 404 because the Production Secret held the old value; resolved by re-registering and redeploying).
- Admin login and content edit and save: **director PASS**.
- New credential values: exact-value comparison showed 0 hits in Git history, tracked files, `out/` and the live JS.

## 5. Git history cleanup

| Step | Result |
|---|---|
| Pre-checks | Local and remote in sync (`0e76f0d`), clean working tree, `main` is the only branch, no tags |
| Backup | `C:\Users\KDT14\sec-backup\snsnodetable-pre-rewrite-20261209.git` (mirror, `fsck` OK). Access limited to the current user, SYSTEM and Administrators. ⚠ **It contains the old (revoked) credentials.** Delete it once the close-out is confirmed. |
| Tool | `git filter-repo` needs Python, which is not installed. The equivalent built-in `git filter-branch --index-filter 'git rm --cached --ignore-unmatch .env.example' --prune-empty` was used instead, with no new tool installed. |
| Scope | `.env.example` removed from all 9 commits on `main` (the 2 commits with real values plus 2 template-only commits) |
| Code preserved | Final tree of the rewritten HEAD vs old HEAD `0e76f0d`: **diff empty** (all source and security fixes preserved) |
| Local cleanup | Removed `refs/original`, expired reflogs, `gc --prune=now` → the leaked blob `7de80ae` **no longer exists** locally |
| Force push | `git push --force-with-lease=main:0e76f0d…` → `0e76f0d...111f948 (forced update)`, pushed only after confirming the remote was not changed in the meantime |
| Re-check | Local and remote `main`: `.env.example` commits 0, secret pattern hits 0, leaked blob unreachable |

**Commit mapping (old → new)**: `622bd31→8f5bb03`, `248e581→2fdd23a`, `488591f→7c4a35e`, `fec1882→6299d49`, `dacbd48→4ae66ea`, `39ed733→42562b4`, `3061fe9→8af81d6`, `402caae→3d776e6`, `0e76f0d→111f948`

**Removal cannot be guaranteed for**
- GitHub: old commits `488591f` and `fec1882` are **still accessible by direct SHA (API 200)**. A GitHub Support request (sensitive data removal, cache and dangling-commit purge) is needed.
- Forks, clones and caches by third parties, including GitGuardian: copies made before 2026-12-09 cannot be removed. This is why revoking the credentials is the actual fix.
- The GitHub Pages build of this repository (`has_pages: true`) is a separate artifact; `.env.example` was not in its latest build.

## 6. Prevention measures

| Measure | State |
|---|---|
| `.env.example` | Blank values only, git-ignored and untracked |
| Env files (`.env*`, `.dev.vars`) | All ignored and untracked |
| `.gitignore` | Added `*.pem`, `*.key`, `*.p12`, `supabase/.temp/`, `supabase/.branches/` |
| Pre-commit scan `.githooks/pre-commit` | Enabled (`core.hooksPath=.githooks`). Fake key, JWT and `.env` file blocked; blocked a false positive in the report itself once (it works) |
| `check:secrets` | OK (no server-only secrets in the static build) |
| Live JS and HTML | Secret patterns 0 |
| Setup for new clones | Documented in the README "Security: required setup for new clones" section |
| Local environment | `.dev.vars` switched to local-stack keys, a fake hook and a dummy SMTP password (no Production credentials on disk) |
| GitHub Push Protection | **Director action recommended**: Settings → Code security → Secret scanning + Push protection (free for public repositories) |

## 7. Production recovery and regression (after the rewrite, `111f948`)

| Item | Result |
|---|---|
| Cloudflare Git integration and auto-deploy | **Deploy successful** (check run success; `sitemap lastmod` 04:40:10Z) |
| `/`, `/privacy/`, `/admin/` | 200 |
| `robots.txt`, `sitemap.xml` | 200 (contents unchanged) |
| `/api/contact` | GET 405, invalid POST 400 (validation works; no email sent) |
| `/api/deploy` | 401 without a session (auth works) |
| Google and Naver verification | Meta tags kept, values match the originals |
| URLs and canonical | `https://snsnodetable.pages.dev/` unchanged |
| Contact send, admin edit and redeploy | Already confirmed by the director; the code and secrets are unchanged since, so not re-tested |

## 8. Unverified items

- **Production image upload**: not tested in Production (local integration test: upload, public read and delete PASS).
- **Supabase API, Auth and Postgres logs, Storage change history**: not verified.
- **Cloudflare deployment history** (old Deploy Hook use by a third party): not verified.
- **Gmail sent mail and account security activity**: not verified.
- `site_settings` change at 2026-12-08 05:46:12Z (14:46:12 KST, 70 seconds after the exposure): **the director needs to confirm it was their own**.
- → **Absence of unauthorized activity or data damage is unconfirmed.**

## 9. Ongoing security procedures

1. Register credentials only in Cloudflare **Production** Secrets (also check Preview). **A new deployment is required** after changing a value.
2. Locally, use only local-stack keys. Never store Production keys in `.dev.vars`.
3. New clone: `git config core.hooksPath .githooks`. `--no-verify` is not allowed.
4. Before deploying, run `npm run check:secrets`.
5. Leak response: revoke and reissue keys immediately → redeploy → verify old keys are rejected → clean history → request a GitHub Support purge.
6. Enable GitHub Secret scanning and Push protection, and keep GitGuardian alerts on.
7. Regular checks: unused keys in the Supabase API Keys screen, the Deploy Hook list, and Gmail app passwords.

## 10. Remaining director actions

- [ ] Ask GitHub Support to purge the old commits (`488591f`, `fec1882`) and caches
- [ ] Enable GitHub Secret scanning and Push protection
- [ ] Review Supabase, Cloudflare and Gmail logs, and confirm the `site_settings` change
- [ ] One Production image upload test
- [ ] Mark the GitGuardian alert resolved
- [ ] Other clones (other PCs) must **re-clone** (old history must not be pushed back)
- [ ] After the close-out is confirmed, delete the backup `C:\Users\KDT14\sec-backup\`
