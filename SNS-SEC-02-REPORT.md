# SNS-SEC-02 — Final verification after credential rotation

- Preceding report: [SNS-SEC-01-REPORT.md](SNS-SEC-01-REPORT.md) · Security fix commit `0e76f0d` (in Production)
- Verification date: 2026-12-09 (UTC times)
- Principle: no actual credential value was printed. Only status codes, booleans and hash comparisons were used.
- Rate limit protection: Production contact submissions were kept to a minimum (2 attempts, both 429 with no send) plus 1 retry after the window cleared.

## Summary

| # | Item | Result | Evidence |
|---|---|---|---|
| 1 | New Supabase secret key works | **PASS** | Read-only check against Production with the new `sb_secret` from `.dev.vars`: **200 with `apikey` only, and 200 with `apikey`+Bearer** (RLS-protected `contact_inquiries` readable → service role). Production Functions return a DB-based 429 (see #9), so the **Cloudflare Production key works too** (indirect). |
| 2 | Old service-role JWT rejected | **PASS** | REST and Auth Admin API return **401** |
| 3 | Old legacy anon key rejected | **PASS (indirect)** | The original anon JWT is not held locally, so it was not tested directly. Supabase answers `"Legacy API keys are disabled"` (401) to legacy JWT keys, so the legacy key system is disabled as a whole. |
| 3a | Old HS256 JWT signing key revoked | **PASS (as far as externally verifiable)** | Valid publishable key + old HS256 JWT (Bearer) → **401** on REST, Auth and Storage. The current JWKS only publishes an `ES256` key. A symmetric key (HS256) never appears in JWKS, so its deletion status must be confirmed visually in Dashboard → JWT Keys. |
| 4 | Old Deploy Hook invalidated | **PASS** | POST → **404** |
| 5 | New Deploy Hook works | **PASS** | POST → **200, `success:true`** → the live `sitemap.xml` `lastmod` changed to 03:40:52Z (build finished and reflected) |
| 6 | Public landing page | **PASS** | `/`, `/privacy/` and `/admin/` return 200; title, canonical and sections render normally |
| 7 | Admin login and CRUD | **PASS (local) / Production pending director** | On the local Supabase stack: admin login OK; social_links create, read, update and delete all OK (test row deleted); anonymous write blocked. **Production admin credentials are not held**, so this must be confirmed by the director in Production. |
| 8 | Admin edit reflected on the live site | **FAIL → being re-verified** | Production `/api/deploy` returned `Deploy Hook HTTP 404` (03:54:27Z). See "Deploy Hook 404 analysis" below. |
| 9 | Contact Me real email | **See the result section below** | Initial attempt: **429** (the same office IP reached the daily cap of 10). Retried once after the window cleared. |
| 10 | Inquiry storage and send status | **PASS (DB) / admin screen pending director** | New secret key query: the latest inquiries have `status=sent` and `failed` recorded correctly (only status and time were viewed) |
| 11 | Image upload and storage access | **PASS (local) / Production pending director** | Local: admin PNG upload OK, public read 200, delete OK (test file removed). Production uploads need admin credentials. |
| 12 | robots.txt and sitemap.xml | **PASS** | Both return 200. robots has `Disallow: /admin/` and the Sitemap line; sitemap lists `/` and `/privacy/` |
| 13 | Google and Naver ownership verification | **PASS** | Live meta tag values **match the original values** (hash comparison, values not printed) |
| 14 | New credentials in Git or build output | **PASS** | Exact-value comparison for the new `sb_secret`, `SMTP_PASS` and Deploy Hook: **0 hits** in all Git history, tracked files, `out/` and the live JS bundle. Pattern scan (`sb_secret_`, JWT, `deploy_hooks/`) also 0. |
| 15 | New keys applied locally and in build env | **PASS (after fix)** | Leaked values gone locally. `.dev.vars` now uses only local stack keys, a fake hook and a dummy SMTP password (see "Local environment cleanup"); integration tests 14/14. Build env (Cloudflare): live bundle publishable key returns 200. |
| — | Old Gmail app password revoked | **PASS** | SMTP AUTH with the old password → **EAUTH 535** |
| — | `.env.secrets-backup` deleted | **Done** | Deleted after all old-key invalidation checks were complete |

## Contact Me (#9) and the new Gmail app password

- Initial attempt at 03:46Z: **429**. All 10 inquiries in the last 24 hours came from the same IP hash (`ffc4…`) → `MAX_PER_DAY=10` reached. The code works as designed. Stored data was not deleted or changed to bypass the limit.
- The oldest entry (2026-12-08 05:36Z) ages out, then one retry is made at **05:38Z**.
- Result: _(filled in below after the retry)_

## Director live review (2026-12-09)

| Item | Result |
|---|---|
| Supabase JWT signing key: ECC (P-256) Current | PASS (director) |
| Old HS256 shared secret Revoked, no previously used keys | PASS (director) |
| Production admin login, content read and save | PASS (director) |
| Admin "publish to live site" (`/api/deploy`) | First attempt FAIL (`Deploy Hook HTTP 404`, 03:54:27Z) → after the director re-registered the Production Secret and redeployed, **PASS (director)** |
| Contact Me real send and receipt | **PASS (director)**. The planned single retry was cancelled as unnecessary (no rate-limit extension) |

> Correction: the earlier report said only Contact Me remained. That was wrong. **Production admin redeploy is also FAIL.**

### Deploy Hook 404 analysis (no values printed)

1. **Code path**: `functions/api/deploy.ts` POSTs `env.CLOUDFLARE_DEPLOY_HOOK_URL` as is. There is no other source, default or hardcoded value. If the value is missing it returns 503, so **a 404 means some URL was bound and the hook server returned 404.**
2. **Direct call vs admin API**: calling the new hook directly → 200 `success:true` (03:40:52Z build). Calling the old hook directly → **404**. The admin API's 404 therefore matches the **old (deleted) hook** response exactly → the Production deployment that served the request (built 03:40:52Z) was **most likely bound to the old URL**.
3. **Likely causes** (dashboard access needed to confirm):
   - (a) The new hook was registered as a Secret only in the **Preview** environment, or the Production value was left as the old one.
   - (b) The secret was changed after the 03:40 deployment was created. Cloudflare Pages binds env/secrets **per deployment at creation time**, so a deployment created before the change keeps the old value.
4. **No overwriting path**: there are no `.github/workflows` in the repository, and `wrangler.toml` has no `[vars]` or secrets. The GitHub Actions run "pages build and deployment" is a **GitHub Pages** build (`has_pages: true`), unrelated to Cloudflare Secrets. There is no wrangler deploy script that overwrites secrets in CI (`pages:deploy` is run manually only).
5. **Test hook not included in Production**: `.dev.vars` is git-ignored and untracked. Wrangler Pages Git builds do not upload `.dev.vars`. `out/` has 0 occurrences of `127.0.0.1:8799` and `deploy_hooks`.
6. **Deployments after the secret change**: 03:40:52Z (direct new-hook call) and **04:01:26Z** (most likely the new hook stored in `.dev.vars` at the time, called by the 03:55Z integration-test run; one rebuild of the same commit, no content change). Whether the Production secret was correct at the time of the 04:01 deployment is unknown.

### Director actions and re-verification

1. Cloudflare Pages → snsnodetable → Settings → Variables and Secrets → **select Production** → re-register `CLOUDFLARE_DEPLOY_HOOK_URL` as a Secret with the new hook (also check that Preview does not hold the old value).
2. **Create a new deployment**: Deployments → latest Production deployment → Retry deployment (or call the new hook directly).
3. After the deployment finishes, run `/admin` → "publish to live site" → it should return success, and the live `sitemap.xml` `lastmod` should change within a few minutes (I can verify this without values).
4. Edit content → publish → check the change on the public page.

## Timeline (UTC / KST)

| Event | UTC | KST |
|---|---|---|
| Problem commit `488591f` created (credentials included) | 2026-12-08 05:44:56 | 2026-12-08 14:44:56 |
| **First public exposure**: push to GitHub (PushEvent) | **2026-12-08 05:45:02** | **2026-12-08 14:45:02** |
| `site_settings` row change | 2026-12-08 05:46:12 | 2026-12-08 14:46:12 (70 seconds after exposure) |
| `.env.example` untracked (`dacbd48`) | 2026-12-08 05:52:59 | 2026-12-08 14:52:59 |
| Security fix `0e76f0d` deployed | 2026-12-09 approx. 03:0x | 2026-12-09 approx. 12:0x |
| New Deploy Hook build reflected | 2026-12-09 03:40:52 | 2026-12-09 12:40:52 |

> The credentials remain readable in Git history to this day, so the exposure window ends at **revocation** (the director's rotation time), not at the untracking.

## Local environment cleanup (additional work)

The local `.dev.vars` mixed local URLs with Production credentials. Values were swapped by comparison only (never printed).

| Key | Before | After |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` / `PUBLISHABLE_KEY` | Local stack (already matching) | Unchanged |
| `SUPABASE_SERVICE_ROLE_KEY` | **Production `sb_secret`** | **Local stack `SECRET_KEY`** |
| `CLOUDFLARE_DEPLOY_HOOK_URL` | **Production Deploy Hook** | Fake hook for integration tests, `http://127.0.0.1:8799/` (the value the test design expects) |
| `SMTP_PASS` (SMTP_HOST=127.0.0.1 local mail catcher) | Real password (presumed) | Dummy value for the local catcher |

- No Production credentials remain on the local disk. **Cloudflare Production Secrets were not changed.**
- Results: local contact → local DB `status=sent` confirmed; **integration tests 14/14 passed** (contact, rate limit, deploy permission, RLS, admin CRUD, image upload, SEO files).
- ⚠ Before the fix, while the integration tests ran (around 03:55Z), the deploy test may have **called the real Production Deploy Hook once**. That would only rebuild the same commit; there is no content change or data damage. The `lastmod` check right after the fix showed no change yet. The result is recorded in the final section.

## Git history cleanup preparation (not performed; approval pending)

| Item | Finding |
|---|---|
| Affected refs | `refs/heads/main` only (local and remote). **No tags, no other branches.** |
| Commits containing `.env.example` | `622bd31`, `248e581` (blank template), **`488591f`, `fec1882` (real values, blob `7de80ae`)** |
| Commits whose hashes change after a rewrite | All **6** commits from `488591f` to HEAD (`622bd31` and `248e581` keep their hashes if the path is removed only from history from that point; if `--path .env.example --invert-paths` applies to all history, all 9 change) |
| Tools | `git-filter-repo` **not installed**, Python **not installed** → requires installing Python and filter-repo, or using BFG (Java). Installing new tools needs approval. |

**Recommended procedure (after approval)**
1. Make a full mirror backup: `git clone --mirror https://github.com/ssw6541/snsnodetable.git backup.git`
2. In a new mirror clone: `git filter-repo --path .env.example --invert-paths` (or `--replace-text` to mask only the values)
3. Verify: `git log --all -- .env.example` is empty; the full-history secret pattern scan returns 0
4. `git push --force --mirror` (or `git push --force origin main`)
5. Other clones (including this local working folder) must **re-clone**, or use `git fetch && git reset --hard origin/main` (back up local uncommitted files such as `.dev.vars` and `.env.local` first)
6. Ask GitHub Support to purge cached views and dangling commits (old SHAs may stay reachable by direct URL)

**Impact on Cloudflare Pages**
- The force push is treated as a new push to `main`, so a **Production rebuild is triggered automatically** (the content is identical).
- The deployment list keeps the old deployments that reference old SHAs, but `.env.example` was never in the build output (`out/`), so **the deployments themselves hold no secrets**. The Git link (commit link) for old SHAs may break.
- The GitHub integration, Deploy Hook, Secrets and custom URLs are not affected.

**Verification after the rewrite**
- [ ] No `.env.example` in `git rev-list --all` (`git log --all -- .env.example` empty)
- [ ] Exact-value and pattern secret scan over full history: 0 hits
- [ ] Remote `main` HEAD tree matches the backup HEAD tree (`git diff backup/main origin/main` empty)
- [ ] Cloudflare auto-deploy succeeds; `/`, `/admin/`, `robots.txt`, `sitemap.xml` 200; verification meta tags kept
- [ ] Contact form and admin deploy button work
- [ ] Re-scan in GitGuardian, then mark resolved
- [ ] `core.hooksPath .githooks` set again in the re-cloned working folder

## Unauthorized activity review (accessible scope)

| Area | Result |
|---|---|
| GitHub | Public events and commit authors are all the owner account. No unknown pushes. |
| Supabase public tables (publishable key) | Rows changed after the leak (2026-12-08 05:44:56Z): only **`site_settings` 1 row, 05:46:12Z** (70 seconds after the leaking push; likely the director's admin edit → **director confirmation needed**). No changes in `site_sections`, `services`, `portfolio_projects` or `social_links`. |
| `contact_inquiries` | 10 rows in the last 24 hours, all from the same IP hash (the director's test environment, presumed). No rows from other IPs. |
| Supabase API, Auth and Postgres logs | **Not verified** (no dashboard log access) |
| Storage object change history | **Not verified** |
| Cloudflare deployment history (old Deploy Hook use) | **Not verified** (no dashboard access) |
| Gmail sent mail and account activity | **Not verified** |

> Because the logs above are not verified, **no damage cannot be concluded.**

## Recommendations (no code changes; not done)

1. (Done) `.dev.vars` switched to local-only keys.
2. When testing contact from the same office network, keep the daily cap of 10 per IP in mind.
3. (Optional) The publishable key is unchanged from the leaked value. It is public by design, but rotating it would also make the leaked history fully obsolete.

## Handover to director for live review

- [ ] Production `/admin` login → content create, edit and delete → click "deploy" → confirm the change on the public page
- [ ] Production image upload, then check it appears on the public page
- [ ] Check the test inquiry email arrived in the Gmail inbox, and check it in the admin inquiry list
- [ ] Supabase Dashboard: JWT Keys show the legacy HS256 key as revoked or deleted; check API, Auth and Postgres logs
- [ ] Cloudflare: deployment history (deployments you did not start), Gmail: sent mail and security activity
- [ ] Confirm the 05:46Z `site_settings` change was your own
- [ ] Mark the GitGuardian alert resolved
- [ ] (Separate approval) Git history rewrite and force push

**Overall verdict: SNS-SEC-02 PASS** (director live review covered admin redeploy, publishing and Contact Me). Production image upload and external service logs remain unverified; see SNS-SEC-03-FINAL.md.
