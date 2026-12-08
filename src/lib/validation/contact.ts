// Shared by the browser form and the Cloudflare Pages Function (functions/api/contact.ts).
export const CONTACT_LIMITS = { name: 50, email: 254, company: 100, service: 60, message: 5000, messageMin: 10 } as const;

export interface ContactInput {
  name: string;
  email: string;
  company: string;
  service: string;
  message: string;
  consent: boolean;
}
export type ContactErrors = Partial<Record<keyof ContactInput, string>>;

// Pragmatic RFC 5322 subset; rejects whitespace, CR/LF and multiple @.
const EMAIL_RE = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/;
// eslint-disable-next-line no-control-regex
const CTRL_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
// eslint-disable-next-line no-control-regex
const LINEBREAK_RE = /[\r\n\u2028\u2029]/;

/** Normalises untrusted input (trim, strip control chars). Single-line fields keep no line breaks. */
export function normalizeContact(raw: Record<string, unknown>): ContactInput {
  const str = (v: unknown) => (typeof v === "string" ? v : "").replace(CTRL_RE, "");
  return {
    name: str(raw.name).trim(),
    email: str(raw.email).trim(),
    company: str(raw.company).trim(),
    service: str(raw.service).trim(),
    message: str(raw.message).replace(/\r\n?/g, "\n").trim(),
    consent: raw.consent === true || raw.consent === "true" || raw.consent === "on",
  };
}

export function validateContact(v: ContactInput, allowedServices?: string[]): ContactErrors {
  const e: ContactErrors = {};
  const L = CONTACT_LIMITS;
  if (!v.name) e.name = "이름을 입력해 주세요.";
  else if (v.name.length > L.name) e.name = `이름은 ${L.name}자 이내로 입력해 주세요.`;
  else if (LINEBREAK_RE.test(v.name)) e.name = "이름에 줄바꿈을 넣을 수 없습니다.";

  if (!v.email) e.email = "이메일을 입력해 주세요.";
  else if (v.email.length > L.email || LINEBREAK_RE.test(v.email) || !EMAIL_RE.test(v.email)) e.email = "올바른 이메일 주소를 입력해 주세요.";

  if (v.company.length > L.company) e.company = `회사·브랜드명은 ${L.company}자 이내로 입력해 주세요.`;
  else if (LINEBREAK_RE.test(v.company)) e.company = "줄바꿈을 넣을 수 없습니다.";

  if (!v.service) e.service = "희망 제작 서비스를 선택해 주세요.";
  else if (v.service.length > L.service || LINEBREAK_RE.test(v.service)) e.service = "올바른 서비스를 선택해 주세요.";
  else if (allowedServices && allowedServices.length && !allowedServices.includes(v.service)) e.service = "목록에 있는 서비스를 선택해 주세요.";

  if (!v.message) e.message = "문의 내용을 입력해 주세요.";
  else if (v.message.length < L.messageMin) e.message = `문의 내용을 ${L.messageMin}자 이상 입력해 주세요.`;
  else if (v.message.length > L.message) e.message = `문의 내용은 ${L.message}자 이내로 입력해 주세요.`;

  if (!v.consent) e.consent = "개인정보 수집 및 이용에 동의해 주세요.";
  return e;
}

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}
