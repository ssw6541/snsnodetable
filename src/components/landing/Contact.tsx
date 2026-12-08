import type { ContactContent } from "@/types/content";
import SectionHeader from "./SectionHeader";
import ContactForm from "./ContactForm";

export default function Contact({ c, email }: { c: ContactContent; email: string | null }) {
  return (
    <section id="contact" className="relative overflow-hidden bg-deep py-24 text-white sm:py-32">
      <div className="absolute inset-0 grid-bg [mask-image:radial-gradient(ellipse_at_20%_30%,black_20%,transparent_70%)]" aria-hidden="true" />
      <div className="container-x relative grid gap-12 lg:grid-cols-[1fr_1.35fr] lg:gap-16">
        <div>
          <SectionHeader dark index="08" eyebrow={c.eyebrow} heading={c.heading} description={c.description} />
          <dl className="mt-10 space-y-5 border-t border-white/10 pt-8 text-[15px]" data-reveal>
            <div className="grid grid-cols-[88px_1fr]">
              <dt className="font-mono text-[12px] uppercase tracking-widest text-white/40">Reply</dt>
              <dd className="text-white/80">입력하신 이메일로 직접 회신</dd>
            </div>
            {email && (
              <div className="grid grid-cols-[88px_1fr]">
                <dt className="font-mono text-[12px] uppercase tracking-widest text-white/40">Email</dt>
                <dd><a href={`mailto:${email}`} className="text-teal link-underline">{email}</a></dd>
              </div>
            )}
            <div className="grid grid-cols-[88px_1fr]">
              <dt className="font-mono text-[12px] uppercase tracking-widest text-white/40">Scope</dt>
              <dd className="text-white/80">소셜 매시업 · 랜딩페이지 · 포트폴리오 · 자동화 · SEO · 운영</dd>
            </div>
          </dl>
        </div>
        <div className="relative bubble overflow-hidden border border-white/10 shadow-[0_40px_100px_-40px_rgba(50,230,226,0.35)]" data-reveal="right">
          <ContactForm services={c.serviceOptions} privacyNotice={c.privacyNotice} />
        </div>
      </div>
    </section>
  );
}
