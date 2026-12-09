# Snsnodetable

**소셜 매시업 전문 웹 제작 스튜디오** Snsnodetable의 공식 랜딩페이지입니다.
공개 랜딩페이지와 관리자 페이지(/admin), 그리고 Nodemailer 문의 메일 기능으로 구성됩니다.

- 배포 대상: Cloudflare Pages(`snsnodetable.pages.dev`)
- 메인 SEO 키워드: **소셜 매시업**
- 대표 제작 사례: TANUKI TABLE(별도의 독립 프로젝트로, 이 저장소에서는 수정하지 않습니다)

## 기술 스택

| 영역 | 기술 |
|---|---|
| 프런트엔드 | Next.js 15(App Router, `output: "export"`), React 19, TypeScript, Tailwind CSS 4 |
| 데이터·인증·이미지 | Supabase(Postgres + RLS, Auth, Storage) |
| 서버 기능 | Cloudflare Pages Functions(`functions/api/*`, `nodejs_compat`) |
| 메일 | Nodemailer(SMTP 465/587) |
| 배포 | Cloudflare Pages + GitHub 연동 + Deploy Hook |

## 아키텍처

```
          (관리자) /admin ──Supabase Auth──▶ Supabase DB / Storage  ◀── RLS가 쓰기 권한을 검증
                    │                               │
                    │ POST /api/deploy              │ npm run build → prebuild(scripts/fetch-content.mjs)
                    ▼                               ▼
   Pages Function(관리자 검증) ─▶ Deploy Hook ─▶ Cloudflare 빌드 ─▶ 정적 HTML(out/) 배포
                                                                     │
  (방문자) 문의 폼 ─ POST /api/contact ─▶ Pages Function ─ Nodemailer ─▶ SMTP ─▶ 운영자 메일함
```

- 공개 페이지는 **빌드 시점에** Supabase의 공개 콘텐츠를 HTML로 굽습니다. 검색엔진은 JavaScript를 실행하지 않아도 모든 본문과 메타데이터를 읽을 수 있습니다.
- 관리자에서 저장하면 DB에 저장됩니다. 이후 **배포 · 반영** 메뉴에서 재배포를 요청해야 공개 HTML과 SEO에 반영됩니다. 대시보드는 `저장 완료 / 배포 요청 / 공개 배포 완료 / 배포 실패`를 구분해 보여줍니다.
- Supabase 환경변수가 없으면 `src/lib/default-content.ts`의 기본 콘텐츠로 빌드됩니다.

## 로컬 실행

```bash
npm install
cp .env.example .env.local          # 값 채우기 (아래 참고)
npm run dev                          # http://localhost:3000 (/api/* 함수는 동작하지 않음)
```

Pages Functions(문의 메일, 재배포)까지 함께 실행하려면 다음과 같이 합니다.

```bash
npm run build                        # out/ 생성
# .dev.vars 에 서버 전용 변수 작성 (.env.example의 Server only 항목)
npm run pages:dev                    # http://localhost:8788 (workerd 런타임)
```

로컬 Supabase로 전체 기능을 테스트하는 방법은 [docs/SUPABASE_SETUP.md](docs/SUPABASE_SETUP.md#로컬-개발-docker)를 참고하세요.

## 환경변수

| 변수 | 공개 여부 | 용도 |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | 공개 | canonical URL, sitemap, OG |
| `NEXT_PUBLIC_SUPABASE_URL` | 공개 | Supabase 프로젝트 URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | 공개 | Publishable(anon) 키. RLS로 보호됨 |
| `SUPABASE_SERVICE_ROLE_KEY` | **비공개** | 문의 기록 저장·요청 빈도 제한(함수 전용) |
| `SMTP_HOST` `SMTP_PORT` `SMTP_SECURE` `SMTP_USER` `SMTP_PASS` | **비공개** | Nodemailer SMTP |
| `MAIL_FROM` `MAIL_TO` | **비공개** | 발신 주소 / 운영자 수신 주소 |
| `CLOUDFLARE_DEPLOY_HOOK_URL` | **비공개** | 관리자 재배포 트리거 |
| `GOOGLE_SITE_VERIFICATION` `NAVER_SITE_VERIFICATION` | 공개(메타 태그) | 소유권 확인 값의 대체 입력. 관리자 SEO 메뉴 값이 우선합니다 |

`NEXT_PUBLIC_*` 외의 값은 브라우저 번들에 포함되지 않습니다. `npm run check:secrets`가 `out/`을 검사합니다.

## 스크립트

| 명령 | 설명 |
|---|---|
| `npm run build` | 콘텐츠 스냅샷(prebuild) 후 정적 빌드 → `out/` |
| `npm run pages:dev` | `out/` + Functions를 로컬 workerd에서 실행 |
| `npm run typecheck` | 앱과 함수 타입 검사 |
| `npm test` | 입력값 검증 단위 테스트 |
| `npm run test:integration` | RLS·Storage·Auth·Functions·SEO 통합 테스트(로컬 Supabase 필요) |
| `npm run check:secrets` | 빌드 결과물의 비밀키 노출 검사 |
| `npm run seed:generate` | `default-content.ts` → `supabase/seed.sql` 재생성 |
| `npm run admin:create` | 관리자 계정 생성 및 등록 |

## 디렉터리 구조

```
src/
  app/                 page.tsx(랜딩), admin/, privacy/, robots.ts, sitemap.ts, build-info.json/, icon.svg
  components/landing/  Header, Hero, About, Services, SocialIntegration, Works, Benefits, Workflow, Faq, Contact, Footer
  components/admin/    AdminApp(인증), Settings/Section/Collection/Deploy/Inquiries 패널
  components/ui/       로고, 아이콘
  lib/                 content(빌드 시 콘텐츠), default-content, supabase/, validation/contact(클라이언트·서버 공용)
  types/               콘텐츠 타입
functions/api/         contact.ts(Nodemailer), deploy.ts(Deploy Hook), _lib/
supabase/              migrations/(스키마·RLS·Storage), seed.sql, config.jsonc(로컬)
scripts/               fetch-content, generate-seed, create-admin, check-secrets
tests/                 validation / rls / api 테스트
docs/                  설정·배포·관리자·SEO 가이드, 테스트 보고서
```

## 문서

- [Supabase 설정](docs/SUPABASE_SETUP.md)
- [Nodemailer 설정 및 호환성 검증](docs/NODEMAILER_SETUP.md)
- [Cloudflare Pages 배포](docs/CLOUDFLARE_DEPLOY.md)
- [관리자 사용 가이드](docs/ADMIN_GUIDE.md)
- [검색엔진 등록 가이드(Google·네이버)](docs/SEO_SETUP_GUIDE.md)
- [테스트 보고서](docs/TEST_REPORT.md)

## Security: required setup for new clones

```bash
git config core.hooksPath .githooks   # enable the pre-commit secret scan (once per clone)
```

- Put real credentials only in `.dev.vars` (local, git-ignored) and Cloudflare **Production Secrets**. Never put real values in `.env.example`.
- The pre-commit hook blocks staged `.env*`, `.dev.vars` and build output, plus JWT, `sb_secret_`, Deploy Hook and secret-variable assignments. Do not use `--no-verify`.
- Before deploying: `npm run check:secrets` (scans the static build for leaked secrets).
- Recommended: GitHub → Settings → Code security → enable **Secret scanning** and **Push protection**.
- Incident history: `SNS-SEC-01-REPORT.md`, `SNS-SEC-02-REPORT.md`, `SNS-SEC-03-FINAL.md`
