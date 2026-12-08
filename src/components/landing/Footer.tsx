import type { SiteSettings, SocialLink } from "@/types/content";
import { Logo } from "@/components/ui/Logo";
import { PlatformGlyph } from "@/components/ui/icons";
import { NAV } from "@/lib/nav";
import { safeHref } from "@/lib/site";

export default function Footer({ s, links }: { s: SiteSettings; links: SocialLink[] }) {
  const year = new Date().getFullYear();
  return (
    <footer className="border-t border-white/10 bg-ink text-white/70">
      {/* closing CTA band */}
      <div className="border-b border-white/10">
        <div className="container-x flex flex-col items-start justify-between gap-6 py-14 md:flex-row md:items-center">
          <p className="text-[26px] font-bold tracking-[-0.03em] text-white sm:text-[32px]">
            채널은 그대로, <span className="text-teal">브랜드의 집</span>을 지으세요.
          </p>
          <a href="#contact" className="btn-primary">프로젝트 문의하기</a>
        </div>
      </div>

      <div className="container-x grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Logo brand={s.brand_name} logoUrl={s.logo_url} dark />
          {s.tagline && <p className="mt-4 max-w-[320px] text-[14px] leading-relaxed">{s.tagline}</p>}
          <dl className="mt-6 space-y-1.5 text-[13px]">
            {s.operator_name && (<div className="flex gap-3"><dt className="text-white/40">운영자</dt><dd>{s.operator_name}</dd></div>)}
            {s.contact_email && (<div className="flex gap-3"><dt className="text-white/40">이메일</dt><dd><a href={`mailto:${s.contact_email}`} className="link-underline">{s.contact_email}</a></dd></div>)}
          </dl>
        </div>
        <nav aria-label="푸터 메뉴">
          <p className="eyebrow text-white/40">Menu</p>
          <ul className="mt-4 space-y-2.5 text-[14px]">
            {NAV.map((n) => <li key={n.href}><a href={n.href} className="link-underline hover:text-white">{n.label}</a></li>)}
            <li><a href="/privacy/" className="link-underline hover:text-white">개인정보 처리방침</a></li>
          </ul>
        </nav>
        <div>
          <p className="eyebrow text-white/40">Social</p>
          {links.length > 0 ? (
            <ul className="mt-4 space-y-2.5 text-[14px]">
              {links.map((l) => {
                const href = safeHref(l.url);
                return href ? (
                  <li key={l.id}>
                    <a href={href} target="_blank" rel="noopener noreferrer me" className="inline-flex items-center gap-2 hover:text-teal">
                      <PlatformGlyph name={l.platform} className="h-4 w-4" /> {l.label}
                    </a>
                  </li>
                ) : null;
              })}
            </ul>
          ) : (
            <p className="mt-4 text-[14px] text-white/40">SNS 채널 준비 중</p>
          )}
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="container-x flex flex-col justify-between gap-2 py-6 text-[12.5px] text-white/40 sm:flex-row">
          <p>{s.copyright_text || `© ${year} ${s.brand_name}. All rights reserved.`}</p>
          <p className="font-mono">Social Mashup Web Studio</p>
        </div>
      </div>
    </footer>
  );
}
