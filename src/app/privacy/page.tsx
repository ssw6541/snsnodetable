import type { Metadata } from "next";
import { getSiteContent } from "@/lib/content";
import { Logo } from "@/components/ui/Logo";

export const metadata: Metadata = {
  title: "개인정보 처리방침",
  description: "Snsnodetable 문의 접수 과정에서의 개인정보 수집·이용·보관 및 파기에 관한 안내입니다.",
  alternates: { canonical: "/privacy/" },
};

export default async function PrivacyPage() {
  const { settings: s } = await getSiteContent();
  const who = s.operator_name || `${s.brand_name} 운영자`;
  return (
    <div className="min-h-screen bg-paper">
      <header className="border-b border-line">
        <div className="container-x flex h-[68px] items-center justify-between">
          <a href="/"><Logo brand={s.brand_name} logoUrl={s.logo_url} /></a>
          <a href="/" className="text-[14px] font-semibold text-ink link-underline">홈으로</a>
        </div>
      </header>
      <main className="container-x max-w-[820px] py-16 sm:py-24">
        <p className="eyebrow text-teal-ink">Privacy Policy</p>
        <h1 className="mt-3 text-[34px] font-bold tracking-[-0.03em] text-ink sm:text-[42px]">개인정보 처리방침</h1>
        <div className="mt-10 space-y-10 text-[15.5px] leading-[1.8] text-text [&_h2]:mb-3 [&_h2]:text-[20px] [&_h2]:font-bold [&_h2]:text-ink [&_li]:ml-5 [&_li]:list-disc">
          <p>{s.brand_name}(이하 “사이트”)는 「개인정보 보호법」에 따라 문의 접수 과정에서 처리하는 개인정보를 다음과 같이 안내합니다.</p>
          <section>
            <h2>1. 수집 항목 및 목적</h2>
            <ul>
              <li>필수: 이름, 이메일, 희망 제작 서비스, 문의 내용 — 제작 문의 확인 및 회신</li>
              <li>선택: 회사 또는 브랜드명 — 상담 준비</li>
              <li>자동 수집: 접속 IP의 단방향 해시값 — 스팸·과다 요청 차단(원본 IP는 저장하지 않음)</li>
            </ul>
          </section>
          <section>
            <h2>2. 보유 및 이용 기간</h2>
            <p>문의 처리 완료 후 1년간 보관한 뒤 지체 없이 파기합니다. 관계 법령에 따라 보존이 필요한 경우 해당 기간 동안 보관합니다.</p>
          </section>
          <section>
            <h2>3. 처리 위탁 및 국외 이전</h2>
            <p>문의 내용은 운영자 이메일 전송을 위해 SMTP 메일 서비스를 거치며, 문의 기록 보관을 위해 데이터베이스 서비스(Supabase)를 이용합니다. 사이트는 Cloudflare Pages를 통해 제공됩니다. 각 서비스의 서버는 국외에 위치할 수 있습니다.</p>
          </section>
          <section>
            <h2>4. 제3자 제공</h2>
            <p>수집한 개인정보를 제3자에게 제공하지 않습니다. 단, 법령에 근거한 요청이 있는 경우는 예외로 합니다.</p>
          </section>
          <section>
            <h2>5. 정보주체의 권리</h2>
            <p>정보주체는 언제든지 자신의 개인정보 열람, 정정, 삭제, 처리 정지를 요구할 수 있으며, 아래 연락처로 요청하시면 지체 없이 조치합니다.</p>
          </section>
          <section>
            <h2>6. 동의 거부 권리</h2>
            <p>개인정보 수집·이용에 동의하지 않을 수 있습니다. 다만 이 경우 문의 접수가 제한됩니다.</p>
          </section>
          <section>
            <h2>7. 개인정보 보호책임자</h2>
            <p>책임자: {who}{s.contact_email ? <> · 이메일: <a className="underline" href={`mailto:${s.contact_email}`}>{s.contact_email}</a></> : " · 연락처는 사이트의 문의 양식을 이용해 주세요."}</p>
          </section>
          <p className="text-[14px] text-muted">본 방침은 사이트 공개일부터 적용됩니다.</p>
        </div>
      </main>
    </div>
  );
}
