# 테스트 보고서

- 작성일: 2026-12-08
- 환경: Windows 11, Node 22.23, Next.js 15.5.29, wrangler 4.171(로컬 workerd), Supabase CLI 3.5 로컬 스택(Postgres 17, Docker), Mailpit(SMTP 수신 서버)
- 판정 기준: **PASS** = 실제로 실행해 확인함 / **BLOCKED** = 외부 계정·인증 정보·배포 권한이 없어 실행하지 못함 / **FAIL** = 실행했으나 실패

## 1. 요약

| 구분 | 결과 |
|---|---|
| 단위 테스트(`npm test`) | 9 / 9 PASS |
| 통합 테스트(`npm run test:integration`: RLS·Storage·Auth·Functions·SEO) | 14 / 14 PASS |
| 비밀키 노출 검사(`npm run check:secrets`) | PASS(38개 파일) |
| 타입 검사(`npm run typecheck`: 앱 + Functions) | PASS |
| 프로덕션 빌드(`npm run build`) | PASS(정적 10개 경로) |
| 브라우저 수동 테스트(데스크톱·모바일 375px) | PASS |
| **실제 Cloudflare 배포 / 실제 메일함 수신 / 검색엔진 등록** | **BLOCKED**(아래 4번) |

## 2. 기능별 테스트 결과

### 과제 필수 기능

| 항목 | 결과 | 검증 내용 |
|---|---|---|
| Next.js로 제작 | PASS | Next 15 App Router, `output: "export"` 정적 빌드 |
| 운영자 소개 포함 | PASS | About 섹션(이름·직함·소개·프로필·전문 분야·역량·철학·링크). 경력과 학력은 생성하지 않음 |
| 소셜 매시업 서비스 소개 | PASS | Hero, Services(6종), Social Integration, Benefits |
| 관리자 로그인 | PASS | 로컬 Supabase Auth로 브라우저 로그인. 권한 없는 계정은 "접근 권한 없음" 처리 |
| 관리자 콘텐츠 수정 | PASS | Hero 문구 수정 → 저장 성공 메시지 → DB 반영 확인 |
| 수정 내용의 공개 페이지 반영 | PASS(로컬) | 저장 → 재빌드 → `out/index.html`에 새 문구 포함 → 대시보드 상태가 "공개 배포 완료"로 전환 |
| Nodemailer 문의 메일 수신 | PASS(로컬 SMTP) / **BLOCKED(실제 메일함)** | 브라우저 폼 제출 → workerd의 Pages Function → Nodemailer → Mailpit 수신(제목·Reply-To·본문 확인) |
| 메인 키워드 '소셜 매시업' | PASS | title, description, keywords, H1, 본문, JSON-LD |
| Google·네이버 등록 준비 | PASS | sitemap, robots, canonical, 소유권 확인 메타 태그 입력 구조, 가이드 문서 |
| Cloudflare Pages 독립 주소 접속 | **BLOCKED** | Cloudflare 계정 권한 없음. `snsnodetable.pages.dev`는 DNS 조회 결과 미사용(NXDOMAIN) |

### 프로젝트 기능

| 항목 | 결과 | 검증 내용 |
|---|---|---|
| TANUKI TABLE 포트폴리오 등록 | PASS | 시드 데이터. URL이 없어 "배포 준비 중" 표시, 가짜 스크린샷 없음 |
| TANUKI TABLE 외부 링크 관리 | PASS | Portfolio 편집에 서비스 URL 입력. `javascript:` URL은 거부됨(UI·DB 제약·렌더링 3중 차단) |
| 제작 사례 추가·수정·삭제 | PASS | 브라우저: 추가 → 검증 오류 → 저장 → 순서 변경 → 삭제 |
| 공개 여부 / 표시 순서 | PASS | 비공개 행은 anon 조회 불가(RLS 테스트), 순서 ↑↓ 저장 |
| 이미지 업로드 | PASS | 관리자 업로드 성공 + 공개 URL 200, 비관리자 업로드 거부, HTML MIME 거부 |
| 모바일·태블릿 | PASS | 375px: 가로 스크롤 없음, 햄버거 메뉴 동작. 데스크톱 1024px 확인 |
| 내비게이션·CTA | PASS | 섹션 앵커 이동, sticky 헤더, 현재 섹션 강조, 모바일 메뉴(ESC로 닫기) |
| 애니메이션·인터랙션 | PASS | Hero CSS 진입 애니메이션, 스크롤 reveal, 이미지 reveal, 연결선 대시 애니메이션, Social Integration 호버 다이어그램, 카드 호버. `prefers-reduced-motion` 대응(CSS로 확인, 기기 설정 변경 테스트는 미실시) |
| FAQ(부가) | PASS | `<details>` 아코디언 + FAQPage JSON-LD |
| 문의 이력 관리(부가) | PASS | 관리자 문의 내역에서 상태 변경·삭제 |

### 보안 및 품질

| 항목 | 결과 | 검증 내용 |
|---|---|---|
| 비인가 관리자 접근 차단 | PASS | anon·비관리자 계정의 쓰기 0건, 관리자 자기 등록 불가, `/api/deploy` 401/403 |
| Supabase RLS | PASS | 통합 테스트 6건(회원가입 비활성화 포함) |
| 비밀키 비노출 | PASS | `out/` 전체에서 서비스 키·SMTP·Hook 값과 패턴 미검출 |
| 문의 입력값 검증 | PASS | 필수값, 헤더 인젝션(CRLF), 제어문자, 허용 목록, 길이 → 422 |
| 스팸·빈도 제한·중복 | PASS | 허니팟·3초 미만·타 출처 → 400/403, 4번째 요청 → 429, 동일 문의 재발송 없음 |
| 발송 실패 처리 | PASS | SMTP 중단 상태에서 502 + 실패 메시지, 기록 `failed/ECONNECTION`. 허위 성공 없음 |
| robots.txt / sitemap.xml | PASS | 자동 테스트 |
| SEO 메타데이터가 HTML에 포함 | PASS | title, canonical, og, JSON-LD, H1 키워드(자동 테스트) |
| 관리자 noindex | PASS | `<meta name="robots" content="noindex, nofollow">` + `X-Robots-Tag` 헤더 |
| 브라우저 콘솔 오류 | PASS | 공개 페이지 오류 0건 |
| 프로덕션 빌드 | PASS | |

## 3. 배포·이메일 검증 결과

- **Nodemailer × Cloudflare 런타임**: 로컬 workerd에서 465(TLS)와 587(STARTTLS)로 smtp.gmail.com에 연결해 AUTH 단계까지 도달했습니다(PASS). 로컬 SMTP 서버로는 실제 발송·수신까지 확인했습니다(PASS). 자세한 내용은 [NODEMAILER_SETUP.md](NODEMAILER_SETUP.md)에 있습니다.
- **실제 Cloudflare 배포와 실제 메일함 수신**: BLOCKED. 배포 후 [CLOUDFLARE_DEPLOY.md](CLOUDFLARE_DEPLOY.md) 5번과 NODEMAILER_SETUP 4번 절차로 확인해야 합니다.
- **Deploy Hook**: 가짜 Hook 서버로 관리자만 호출 가능함, 요청 기록, 1분 쿨다운을 확인했습니다(PASS). 실제 Cloudflare Hook 호출은 BLOCKED입니다.

## 4. 디렉터 직접 설정 필요 항목

1. Supabase 프로젝트 생성, 마이그레이션·시드 적용, 회원가입 OFF, 관리자 계정 등록([SUPABASE_SETUP.md](SUPABASE_SETUP.md))
2. SMTP 계정(예: Gmail 앱 비밀번호) 준비
3. GitHub 저장소 생성·푸시, Cloudflare Pages 프로젝트(`snsnodetable`) 생성, 환경변수·Secret·Deploy Hook 등록
4. 배포 후 실제 접속, 관리자 수정 → 재배포, 문의 메일 수신 확인
5. 운영자 실명·프로필·SNS 링크·연락처 입력, TANUKI TABLE 배포 주소·스크린샷 등록
6. Google Search Console·네이버 서치어드바이저 등록([SEO_SETUP_GUIDE.md](SEO_SETUP_GUIDE.md))

## 5. 알려진 문제 및 제한사항

- 관리자에서 저장한 내용은 **재배포 후에** 공개 사이트에 반영됩니다(정적 HTML·SEO를 위한 설계). 빌드에는 보통 1~3분이 걸립니다.
- 배포 상태의 "공개 배포 완료"는 `/build-info.json`의 빌드 시각으로 판단합니다. 항목 삭제는 수정 시각이 남지 않으므로 삭제 후에는 수동으로 재배포해야 합니다.
- Supabase 서비스 키를 함수에 등록하지 않으면 요청 빈도 제한이 isolate 메모리 기준으로만 동작합니다(약한 보호).
- 네이버·구글 메뉴 이름은 서비스 UI 개편에 따라 달라질 수 있습니다.
- 기본 폰트(Pretendard)는 jsDelivr CDN에서 불러옵니다.
- 실제 SNS API 연동과 실시간 피드는 과제 범위 밖이라 구현하지 않았습니다(Social Integration 섹션에 정책 안내 문구 포함).
