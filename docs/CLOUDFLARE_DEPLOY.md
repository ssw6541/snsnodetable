# Cloudflare Pages 배포

공식 문서:
- 정적 Next.js 배포: https://developers.cloudflare.com/pages/framework-guides/nextjs/deploy-a-static-nextjs-site/
- Deploy Hooks: https://developers.cloudflare.com/pages/configuration/deploy-hooks/
- TCP Sockets(SMTP): https://developers.cloudflare.com/workers/runtime-apis/tcp-sockets/

## 0. 주소 사용 가능 여부

2026-12-08 기준으로 `snsnodetable.pages.dev`는 DNS 조회 결과 **존재하지 않습니다(NXDOMAIN)**. 아직 다른 프로젝트가 쓰고 있지 않으므로 사용할 수 있을 것으로 보입니다.
Pages 주소는 **프로젝트 이름**으로 정해집니다. 프로젝트 이름을 반드시 `snsnodetable`로 만드세요.
이미 사용 중이라면 Cloudflare가 `snsnodetable-xxx.pages.dev` 형태로 배정합니다. 그런 경우에도 브랜드명은 바꾸지 말고 배정된 주소를 보고하세요(예비 후보: `snsnodetable-studio`, `snsnodetable-web`).

## 1. GitHub 저장소 연결

```bash
git add -A && git commit -m "Initial Snsnodetable landing page"
git branch -M main
git remote add origin https://github.com/<계정>/snsnodetable.git
git push -u origin main
```
`.env*`(예시 파일 제외), `.dev.vars`, `.content/`, `out/`는 `.gitignore`로 제외되어 있습니다.

## 2. Pages 프로젝트 생성

1. Cloudflare 대시보드 → **Workers & Pages → Create → Pages → Connect to Git**으로 이동합니다.
2. GitHub 계정을 연결하고 `snsnodetable` 저장소를 선택합니다.
3. 빌드 설정을 다음과 같이 입력합니다.

| 항목 | 값 |
|---|---|
| Project name | `snsnodetable` |
| Production branch | `main` |
| Framework preset | `Next.js (Static HTML Export)` |
| Build command | `npm run build` |
| Build output directory | `out` |
| Root directory | (비워둠) |

4. **Environment variables**: 아래 3번 값을 먼저 넣고 **Save and Deploy**를 누릅니다.

`functions/` 디렉터리와 `wrangler.toml`(`nodejs_compat`)은 자동으로 인식됩니다. 혹시 Functions의 호환성 플래그가 적용되지 않으면 **Settings → Runtime → Compatibility flags**에 `nodejs_compat`를 추가하고, Compatibility date를 `2026-10-01` 이후로 설정하세요.

## 3. 환경변수 및 Secrets 등록

**Settings → Variables and Secrets → Production**(Preview에도 필요하면 동일하게 등록)

| 이름 | 타입 | 예시 |
|---|---|---|
| `NODE_VERSION` | Text | `22` |
| `NEXT_PUBLIC_SITE_URL` | Text | `https://snsnodetable.pages.dev` |
| `NEXT_PUBLIC_SUPABASE_URL` | Text | `https://<ref>.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Text | `sb_publishable_…` |
| `SUPABASE_SERVICE_ROLE_KEY` | **Secret** | `sb_secret_…` |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_SECURE` | **Secret** (wrangler.toml 사용 시 Text 변수는 무시됨) | `smtp.gmail.com` / `465` / `true` |
| `SMTP_USER` / `SMTP_PASS` | **Secret** | 발송 계정 / 앱 비밀번호 |
| `MAIL_FROM` / `MAIL_TO` | **Secret** | `Snsnodetable <발송계정>` / 운영자 수신 주소 |
| `CLOUDFLARE_DEPLOY_HOOK_URL` | **Secret** | 4번에서 생성 |

Pages에서는 같은 변수가 빌드와 Functions 양쪽에 적용됩니다. `NEXT_PUBLIC_*`만 브라우저 번들에 포함됩니다.

## 4. Deploy Hook 설정(관리자 → 공개 반영)

1. **Settings → Builds → Deploy hooks → Add deploy hook**으로 이동합니다.
2. 이름은 `admin-publish`, 브랜치는 `main`으로 하고 저장합니다. 생성된 URL을 복사합니다.
3. 3번의 `CLOUDFLARE_DEPLOY_HOOK_URL` **Secret**에 붙여넣고 재배포합니다.

URL은 누구나 호출할 수 있는 트리거이므로 공개하지 마세요. 관리자 페이지는 이 URL을 직접 알지 못합니다. 대신 `/api/deploy` 함수가 관리자 세션과 `admin_users` 등록 여부를 확인한 뒤 서버에서 대신 호출합니다(1분 쿨다운).

## 5. 배포 주소 확인

배포가 끝나면 다음 주소를 확인합니다.
- `https://snsnodetable.pages.dev/`: HTTPS로 접속되는지
- `https://snsnodetable.pages.dev/admin/`: 직접 접근 시 로그인 화면이 나오는지
- `https://snsnodetable.pages.dev/robots.txt`, `/sitemap.xml`, `/build-info.json`
- 페이지 소스 보기에서 `<title>소셜 매시업 전문 웹 제작 | Snsnodetable</title>`, `og:*`, `application/ld+json`가 있는지
- Contact Me 실제 발송([NODEMAILER_SETUP.md](NODEMAILER_SETUP.md) 4번)

Supabase **Authentication → URL Configuration**의 Site URL도 실제 주소로 설정합니다.

## 6. 재배포 방법

- 코드 변경: `main`에 push하면 자동으로 빌드·배포됩니다.
- 콘텐츠 변경: 관리자 → **배포 · 반영 → 공개 사이트에 반영**을 누르거나, `curl -X POST "<Deploy Hook URL>"`을 실행합니다.
- 수동: Cloudflare → Deployments → 최신 배포의 **⋯ → Retry deployment**
- CLI(선택): `npx wrangler login` 후 `npm run pages:deploy`

## 7. 배포 오류 해결

| 증상 | 조치 |
|---|---|
| 빌드 로그 `[fetch-content] Failed to load …` | Supabase URL·키 확인, 마이그레이션 적용 여부 확인. 의도적으로 빌드를 실패시켜 오래된 콘텐츠가 배포되지 않도록 함 |
| `Supabase is configured but .content/site-content.json is missing` | Build command가 `npm run build`인지 확인(`next build`만 실행하면 prebuild가 빠짐) |
| Node 버전 오류 | `NODE_VERSION=22` 변수 추가 |
| `/api/contact` 500, 로그에 `No such module "node:…"` | `nodejs_compat` 플래그 또는 compatibility date 확인 |
| 관리자 저장 후 공개 페이지가 그대로임 | 재배포가 필요함. 배포 · 반영 상태와 Deployments 빌드 로그 확인 |
| 배포 · 반영이 "배포 실패 또는 지연" | Deployments에서 빌드 로그 확인. Hook URL이 삭제·재생성됐다면 Secret 갱신 |
| `/admin` 로그인 후 "접근 권한이 없습니다" | 해당 계정이 `admin_users`에 없음([SUPABASE_SETUP.md](SUPABASE_SETUP.md) 4번) |
