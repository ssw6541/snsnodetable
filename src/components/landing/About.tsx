/* eslint-disable @next/next/no-img-element */
import type { AboutContent } from "@/types/content";
import SectionHeader from "./SectionHeader";
import { ArrowUpRight } from "@/components/ui/icons";
import { safeHref } from "@/lib/site";

export default function About({ c }: { c: AboutContent }) {
  const initials = c.operatorName.replace(/\s+/g, "").slice(0, 2).toUpperCase();
  return (
    <section id="about" className="relative bg-paper py-24 sm:py-32">
      <div className="container-x">
        <SectionHeader eyebrow={c.eyebrow} heading={c.heading} index="01" />

        <div className="mt-14 grid gap-12 lg:grid-cols-[400px_1fr] lg:gap-16">
          {/* profile */}
          <div>
            <div className="relative" data-reveal="image">
              {c.profileImageUrl ? (
                <img src={c.profileImageUrl} alt={`${c.operatorName} 프로필 사진`} className="aspect-[4/5] w-full bubble object-cover" />
              ) : (
                <div className="relative grid aspect-[4/5] w-full place-items-center overflow-hidden bubble bg-ink-2 grid-bg" role="img" aria-label={`${c.operatorName} 프로필 이미지 (관리자 페이지에서 등록)`}>
                  <span className="text-[96px] font-bold tracking-[-0.05em] text-teal">{initials}</span>
                  <span className="absolute bottom-4 left-4 font-mono text-[11px] uppercase tracking-widest text-white/40">profile</span>
                </div>
              )}
              <span className="absolute -right-3 -top-3 h-6 w-6 border-r-2 border-t-2 border-teal" aria-hidden="true" />
              <span className="absolute -bottom-3 -left-3 h-6 w-6 border-b-2 border-l-2 border-teal" aria-hidden="true" />
            </div>
            <div className="mt-6 border-t border-line pt-5" data-reveal>
              <p className="text-[22px] font-bold tracking-[-0.02em] text-ink">{c.operatorName}</p>
              <p className="mt-1 font-mono text-[13px] text-muted">{c.operatorRole}</p>
              {c.links.length > 0 && (
                <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
                  {c.links.map((l) => {
                    const href = safeHref(l.href);
                    return href ? (
                      <li key={l.label + l.href}>
                        <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[14px] font-semibold text-ink link-underline">
                          {l.label} <ArrowUpRight />
                        </a>
                      </li>
                    ) : null;
                  })}
                </ul>
              )}
            </div>
          </div>

          {/* intro */}
          <div>
            <p className="text-[20px] leading-[1.75] text-text sm:text-[22px]" data-reveal>{c.bio}</p>

            <h3 className="eyebrow mt-12 text-muted" data-reveal>주요 전문 분야</h3>
            <ul className="mt-4 flex flex-wrap gap-2">
              {c.expertise.map((e, i) => (
                <li key={e} className="bubble-sm border border-line bg-paper-2 px-3 py-1.5 text-[14px] font-medium text-ink" data-reveal style={{ ["--i" as string]: i }}>
                  {e}
                </li>
              ))}
            </ul>

            <div className="mt-12 grid gap-px overflow-hidden bubble border border-line bg-line sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
              {c.capabilities.map((cap, i) => (
                <div key={cap.title} className="bg-paper p-6" data-reveal style={{ ["--i" as string]: i }}>
                  <span className="font-mono text-[12px] text-teal-ink">0{i + 1}</span>
                  <h3 className="mt-3 text-[18px] font-bold text-ink">{cap.title}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-muted">{cap.description}</p>
                </div>
              ))}
            </div>

            <blockquote className="mt-12 border-l-[3px] border-teal pl-6" data-reveal>
              <p className="eyebrow text-muted">Philosophy</p>
              <p className="mt-3 text-[20px] font-semibold leading-relaxed tracking-[-0.01em] text-ink">“{c.philosophy}”</p>
            </blockquote>
          </div>
        </div>
      </div>
    </section>
  );
}
