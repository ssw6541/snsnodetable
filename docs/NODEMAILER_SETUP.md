# Nodemailer(Contact Me) 설정

문의 폼은 `POST /api/contact`(Cloudflare Pages Function, `functions/api/contact.ts`)로 전송됩니다.
이 함수가 **Nodemailer**와 SMTP를 통해 운영자 메일(`MAIL_TO`)로 메일을 보냅니다.

## 1. Cloudflare 호환성 검증 결과

| 항목 | 결과 | 근거 |
|---|---|---|
| Node.js 호환성 설정 | PASS | `wrangler.toml`: `compatibility_flags = ["nodejs_compat"]`, `compatibility_date = "2026-10-01"` |
| Nodemailer 패키지 실행 | PASS | wrangler 4.171 + workerd(Cloudflare 런타임)에서 번들·실행 성공 |
| SMTP 서버 연결(465, 암묵적 TLS) | PASS | 로컬 workerd → smtp.gmail.com:465 TLS 핸드셰이크, AUTH 단계 도달(테스트 계정이라 535 응답) |
| SMTP 서버 연결(587, STARTTLS) | PASS | 로컬 workerd → smtp.gmail.com:587 STARTTLS 성공, AUTH 단계 도달 |
| 실제 발송·수신(로컬) | PASS | workerd → 로컬 SMTP 서버(Mailpit) 발송·수신, 제목·Reply-To·본문 검증(자동 테스트) |
| **실제 배포 환경에서 실제 메일함 수신** | **BLOCKED** | SMTP 인증 정보와 Cloudflare 배포 권한이 아직 제공되지 않음. 배포 후 아래 4번으로 검증 |

참고 사항:
- Cloudflare Workers는 **25번 포트 발신이 차단**됩니다. 반드시 **465(SMTP_SECURE=true)** 또는 **587(SMTP_SECURE=false, STARTTLS 강제)**을 사용하세요.
- **운영(Cloudflare 엣지) 연결 방식**: 운영 엣지에서는 Nodemailer 기본 연결(IP 리터럴 TLS 거부)과 Node 호환 `tls.connect({ socket })` STARTTLS 전환(UPGRADE_TIMEOUT으로 정지)이 모두 실패합니다. 그래서 `functions/api/_lib/smtp-socket.ts`가 Nodemailer 공식 `getSocket` 옵션으로 Cloudflare 기본 TCP API(`cloudflare:sockets`)를 사용합니다. 465는 TLS(`secureTransport: on`)로, 587은 STARTTLS(Greeting/EHLO/STARTTLS 후 `startTls()`)로 연결합니다. 인증서 검증은 런타임이 수행하며 비활성화하지 않습니다. 이후 EHLO/AUTH/MAIL/RCPT/DATA는 Nodemailer가 그대로 처리합니다. 평문 포트(로컬 Mailpit)는 `node:net`을 사용합니다. 실패 시 로그에는 `build`, `code`, `command`, `timeoutType`, `responseCode`, 단계별 소요 시간만 기록되며 인증정보나 본문은 기록되지 않습니다.
- 로컬 workerd 로그에 `startTls called with unsupported expectedServerHostname option` 경고가 한 번 출력되지만 STARTTLS와 인증은 정상 진행됩니다. 465 포트를 쓰면 이 경고가 나오지 않습니다.
- 로컬 workerd는 프로덕션과 같은 런타임이지만, 프로덕션 네트워크 정책까지 동일하다고 보장하지는 않습니다. 그래서 배포 후 실발송 확인이 필요합니다.

## 2. SMTP 제공자 설정(무료 예시: Gmail)

1. 발송용 Google 계정에서 **2단계 인증**을 켭니다.
2. https://myaccount.google.com/apppasswords 에서 **앱 비밀번호**(16자리)를 생성합니다.
3. 다음 값을 사용합니다.
   ```env
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=465
   SMTP_SECURE=true
   SMTP_USER=발송계정@gmail.com
   SMTP_PASS=앱비밀번호16자리
   MAIL_FROM=Snsnodetable <발송계정@gmail.com>   # Gmail은 인증된 계정 주소만 From으로 허용
   MAIL_TO=운영자수신주소@example.com
   ```
다른 SMTP 서비스(네이버 메일 SMTP, Brevo, Zoho 등)도 465/587을 지원하면 사용할 수 있습니다. 네이버 메일은 *환경설정 → POP3/IMAP 설정*에서 SMTP를 사용함으로 바꿔야 하며, 호스트는 `smtp.naver.com`, 포트는 465입니다. 유료 플랜이 필요한 서비스는 디렉터 승인 없이 가입하지 않습니다.

## 3. 환경변수 등록

- **Cloudflare**: Pages 프로젝트 → **Settings → Variables and Secrets → Production**에서 위 7개 값을 추가합니다. 7개 모두 **Secret** 타입으로 등록합니다(이 프로젝트는 wrangler.toml을 쓰므로 대시보드의 Text 변수는 Functions에 전달되지 않습니다). 저장 후 재배포해야 적용됩니다.
- **로컬**: 프로젝트 루트의 `.dev.vars`에 추가합니다(git에서 제외됨).
- 선택: `SUPABASE_SERVICE_ROLE_KEY`를 함께 등록하면 문의가 `contact_inquiries`에 기록되고, IP 기반 요청 빈도 제한과 중복 방지가 DB 기준으로 동작합니다. 등록하지 않으면 isolate 메모리 기준으로 동작합니다.

## 4. 발송 테스트

배포 후:
1. `https://snsnodetable.pages.dev/#contact`에서 문의를 작성합니다. 폼을 연 뒤 3초 이상 지난 후에 제출해야 합니다.
2. 성공 화면이 나오고 `MAIL_TO` 메일함에 `[Snsnodetable 문의] …` 메일이 도착하는지 확인합니다.
3. 받은 메일에서 **답장**을 누르면 수신자가 문의자 이메일(Reply-To)로 지정되는지 확인합니다.
4. 관리자 → **문의 내역**에서 상태가 `메일 발송됨`인지 확인합니다.

로컬에서 실제 SMTP 없이 테스트하려면 다음과 같이 합니다.
```bash
docker run -d --name snsnodetable-mailpit -p 1025:1025 -p 8025:8025 axllent/mailpit
# .dev.vars: SMTP_HOST=127.0.0.1 SMTP_PORT=1025 SMTP_SECURE=false
npm run build && npm run pages:dev
# http://localhost:8025 에서 수신 메일 확인
```

## 5. 보안 및 검증 동작

| 보호 항목 | 구현 |
|---|---|
| 서버 측 입력값 검증 | `src/lib/validation/contact.ts`(클라이언트와 공용), 필수값·길이·이메일 형식·서비스 허용 목록(DB 기준) |
| 이메일 헤더 인젝션 방지 | 이름·이메일·회사·서비스에 줄바꿈과 제어문자가 있으면 거부. Reply-To는 검증된 주소만 사용 |
| XSS | HTML 메일 본문의 모든 사용자 입력을 escape 처리 |
| 요청 빈도 제한 | IP 해시 기준 10분 3건, 24시간 10건 → 429 |
| 스팸 방지 | 허니팟 필드, 최소 입력 시간 3초, 동일 출처(Origin) 검사, JSON 전용, 20KB 제한 |
| 중복 전송 방지 | 같은 이메일+내용이 24시간 안에 이미 발송됐으면 재발송하지 않음. 버튼 이중 클릭 방지 |
| 발송 실패 처리 | 실패 시 502와 실패 메시지, "다시 시도" 버튼. **허위 성공 표시 없음**. 기록은 `failed`로 남음 |
| 스팸 릴레이 방지 | 문의자에게 자동 회신을 보내지 않음 |
| 개인정보 | 원본 IP는 저장하지 않음(SHA-256 해시만 저장). 인증 정보는 서버 환경변수에만 둠 |

## 6. 오류 해결

| 증상 | 원인·조치 |
|---|---|
| "메일 발송 설정이 아직 완료되지 않아…"(503) | `SMTP_HOST/PORT/USER/PASS/MAIL_TO` 중 누락. Cloudflare 변수를 등록한 뒤 재배포 |
| "메일 서버 오류로…"(502), 기록 오류 `EAUTH` | 계정이나 앱 비밀번호 오류. Gmail은 일반 비밀번호를 쓸 수 없음 |
| 기록 오류 `ECONNECTION` / `ETIMEDOUT` | 포트·호스트 확인. 25번 포트는 사용 불가. 465는 SMTP_SECURE=true, 587은 false |
| 메일이 스팸함으로 감 | `MAIL_FROM`을 인증된 계정 주소로 설정 |
| 429 | 정상적인 요청 빈도 제한. 10분 후 재시도 |
| 함수 로그 확인 | Cloudflare → Pages 프로젝트 → Deployments → 해당 배포 → **Functions → Real-time logs** |
