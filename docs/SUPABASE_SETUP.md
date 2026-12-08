# Supabase 설정

Snsnodetable 전용 Supabase 프로젝트를 사용합니다. **TANUKI TABLE의 Supabase 프로젝트와는 분리하세요.** 무료(Free) 플랜으로 충분합니다.

## 1. 프로젝트 생성

1. https://supabase.com/dashboard 에 접속한 뒤 **New project**를 클릭합니다.
2. Name은 `snsnodetable`로 하고, Region은 `Northeast Asia (Seoul)`을 권장합니다. DB 비밀번호는 안전하게 보관하세요.
3. 생성이 끝나면 **Project Settings → API Keys**에서 다음 두 값을 확인합니다.
   - Project URL → `NEXT_PUBLIC_SUPABASE_URL`
   - Publishable key(`sb_publishable_…`) → `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - Secret key(`sb_secret_…`, 또는 legacy `service_role`) → `SUPABASE_SERVICE_ROLE_KEY` (**서버 전용**, 절대 공개 금지)

## 2. 마이그레이션 적용

방법 A(대시보드):
1. **SQL Editor → New query**에서 `supabase/migrations/20261208000000_init.sql` 전체를 붙여넣고 **Run**을 누릅니다.
2. 새 쿼리를 열어 `supabase/seed.sql` 전체를 붙여넣고 **Run**을 누릅니다. 이 스크립트는 기본 콘텐츠와 TANUKI TABLE 사례를 넣으며, 여러 번 실행해도 안전합니다.

방법 B(CLI):
```bash
npx supabase login
npx supabase link --project-ref <프로젝트 ref>
npx supabase db push            # migrations 적용
# seed.sql은 SQL Editor에서 실행하거나: psql "<DB 연결 문자열>" -f supabase/seed.sql
```

마이그레이션은 다음을 생성합니다.

| 대상 | 내용 |
|---|---|
| 테이블 | `admin_users`, `site_settings`(단일 행), `site_sections`(jsonb), `services`, `portfolio_projects`, `social_links`, `contact_inquiries` |
| 함수 | `is_admin()`: security definer, 현재 사용자가 `admin_users`에 있는지 확인 |
| RLS | 공개(anon)는 공개 상태인 콘텐츠만 읽기 가능 / 관리자만 추가·수정·삭제 / 문의 기록은 관리자만 읽기 가능 |
| Storage | `site-assets` 버킷(공개 읽기, 관리자만 업로드·수정·삭제, 이미지 MIME만 허용, 5MB 제한) |

## 3. 일반 회원가입 비활성화 (필수)

**Authentication → Sign In / Providers**에서 다음을 설정합니다.
- **Allow new users to sign up**: **OFF**
- Email provider: ON (관리자 로그인용)

이렇게 하면 공개 회원가입이 막힙니다. 설령 누군가 계정을 만들더라도 `admin_users`에 없으면 RLS가 모든 쓰기를 거부합니다.

## 4. 관리자 계정 생성

방법 A(스크립트, 권장): 아래 명령은 본인 PC에서만 실행하세요. 서비스 키는 셸 기록에 남지 않도록 주의합니다.
```bash
SUPABASE_URL=https://<ref>.supabase.co \
SUPABASE_SERVICE_ROLE_KEY=<secret key> \
ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='<강한 비밀번호>' \
npm run admin:create
```
PowerShell에서는 다음과 같이 실행합니다.
```powershell
$env:SUPABASE_URL="https://<ref>.supabase.co"; $env:SUPABASE_SERVICE_ROLE_KEY="<secret key>"; $env:ADMIN_EMAIL="you@example.com"; $env:ADMIN_PASSWORD="<강한 비밀번호>"; npm run admin:create
```

방법 B(대시보드):
1. **Authentication → Users → Add user → Create new user**에서 이메일과 비밀번호를 입력하고 *Auto Confirm User*를 체크합니다.
2. **SQL Editor**에서 다음을 실행합니다.
   ```sql
   insert into public.admin_users (user_id, email)
   select id, email from auth.users where email = 'you@example.com';
   ```

관리자를 제거하려면 `delete from public.admin_users where email = '…';`를 실행합니다.

## 5. 인증 URL 설정

**Authentication → URL Configuration**
- Site URL: `https://snsnodetable.pages.dev`
- Redirect URLs: `https://snsnodetable.pages.dev/**`, `http://localhost:8788/**`

(이메일+비밀번호 로그인만 사용하므로 리디렉션은 필수가 아니지만, 비밀번호 재설정 등을 위해 설정해 둡니다.)

## 6. RLS 확인

**Database → Tables**에서 7개 테이블 모두 *RLS enabled*로 표시되는지 확인합니다.
빠른 수동 점검(브라우저 콘솔이나 curl, publishable key 사용):
```bash
# 공개 콘텐츠 읽기: 200 + 데이터
curl "https://<ref>.supabase.co/rest/v1/services?select=title" -H "apikey: <publishable key>"
# 문의 기록 읽기: [] (anon은 볼 수 없음)
curl "https://<ref>.supabase.co/rest/v1/contact_inquiries?select=*" -H "apikey: <publishable key>"
```
전체 자동 테스트는 로컬 스택에서 `npm run test:integration`으로 실행합니다(아래 참고).

## 7. 환경변수 확인

| 위치 | 필요한 값 |
|---|---|
| Cloudflare Pages(Production, 빌드+함수) | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`(Secret) |
| 로컬 `.env.local` | `NEXT_PUBLIC_*` |
| 로컬 `.dev.vars` | 함수용 전체 변수 |

빌드 로그에 `[fetch-content] Wrote .content/site-content.json (services=…)`가 보이면 연결된 것입니다.

## 로컬 개발 (Docker)

Docker Desktop이 실행 중이어야 합니다.
```bash
npx supabase start -x studio,realtime,edge-runtime,logflare,vector,supavisor,imgproxy,postgres-meta,mailpit
# → 마이그레이션과 seed.sql이 자동 적용됨. 출력되는 PUBLISHABLE_KEY / SECRET_KEY를 .env.local / .dev.vars에 입력
SUPABASE_URL=http://127.0.0.1:54321 SUPABASE_SERVICE_ROLE_KEY=<SECRET_KEY> ADMIN_EMAIL=admin@snsnodetable.test ADMIN_PASSWORD=<임의> npm run admin:create
npx supabase stop        # 종료
```
`supabase/config.jsonc`는 로컬 전용 설정입니다(회원가입 비활성화 반영).
