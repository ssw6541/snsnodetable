/* eslint-disable @next/next/no-img-element */
import type { PortfolioProject } from "@/types/content";
import SectionHeader from "./SectionHeader";
import { ArrowUpRight } from "@/components/ui/icons";
import { safeHref } from "@/lib/site";

function Cover({ p }: { p: PortfolioProject }) {
  if (p.image_url) {
    return <img src={p.image_url} alt={p.image_alt || `${p.title} 서비스 화면`} loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]" />;
  }
  // Typographic cover — deliberately NOT a fake product screenshot.
  return (
    <div className="relative grid h-full w-full place-items-center bg-ink-2 grid-bg" role="img" aria-label={`${p.title} 커버 (실제 스크린샷 등록 예정)`}>
      <span className="px-6 text-center text-[34px] font-bold tracking-[-0.03em] text-white sm:text-[44px]">{p.title}</span>
      <span className="absolute bottom-4 left-4 font-mono text-[11px] uppercase tracking-widest text-white/40">screenshot coming soon</span>
    </div>
  );
}

function ProjectCta({ p }: { p: PortfolioProject }) {
  const href = safeHref(p.service_url);
  if (!href) {
    return (
      <span className="inline-flex items-center gap-2 bubble-sm border border-dashed border-line px-4 py-2.5 text-[14px] font-semibold text-muted">
        <span className="h-2 w-2 rounded-full bg-coral" /> 배포 준비 중
      </span>
    );
  }
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="btn-primary-dark">
      {p.cta_label || "서비스 방문"} <ArrowUpRight className="arrow" />
    </a>
  );
}

export default function Works({ projects }: { projects: PortfolioProject[] }) {
  const featured = projects.filter((p) => p.is_featured);
  const others = projects.filter((p) => !p.is_featured);
  return (
    <section id="works" className="bg-paper-2 py-24 sm:py-32">
      <div className="container-x">
        <SectionHeader align="center" index="04" eyebrow="Featured Works" heading="실제로 만든 소셜 매시업" description="Snsnodetable이 직접 기획하고 개발한 프로젝트입니다." />

        {projects.length === 0 && <p className="mt-12 text-muted">등록된 제작 사례가 곧 공개됩니다.</p>}

        <div className="mt-14 space-y-16">
          {featured.map((p, idx) => (
            <article key={p.id} className="group grid gap-8 lg:grid-cols-[1.25fr_1fr] lg:gap-14">
              <div className={`aspect-[16/10] overflow-hidden bubble border border-line ${idx % 2 ? "lg:order-2" : ""}`} data-reveal="image">
                <Cover p={p} />
              </div>
              <div className="flex flex-col justify-center">
                <p className="eyebrow text-teal-ink" data-reveal>{p.category}</p>
                <h3 className="mt-3 text-[34px] font-bold tracking-[-0.03em] text-ink sm:text-[42px]" data-reveal style={{ ["--i" as string]: 1 }}>{p.title}</h3>
                <p className="mt-4 text-[17px] leading-relaxed text-text" data-reveal style={{ ["--i" as string]: 2 }}>{p.summary}</p>
                {p.description && <p className="mt-3 text-[15px] leading-relaxed text-muted" data-reveal style={{ ["--i" as string]: 2 }}>{p.description}</p>}
                <dl className="mt-8 grid grid-cols-[96px_1fr] gap-y-3 border-t border-line pt-6 text-[14px]" data-reveal style={{ ["--i" as string]: 3 }}>
                  {p.tech_stack.length > 0 && (<><dt className="font-mono text-muted">STACK</dt><dd className="font-semibold text-ink">{p.tech_stack.join(" · ")}</dd></>)}
                  {p.tags.length > 0 && (
                    <>
                      <dt className="font-mono text-muted">FOCUS</dt>
                      <dd className="flex flex-wrap gap-1.5">
                        {p.tags.map((t) => <span key={t} className="rounded-xs bg-paper-2 px-2 py-0.5 text-[13px] text-ink">{t}</span>)}
                      </dd>
                    </>
                  )}
                </dl>
                <div className="mt-8" data-reveal style={{ ["--i" as string]: 4 }}><ProjectCta p={p} /></div>
              </div>
            </article>
          ))}
        </div>

        {others.length > 0 && (
          <ul className="mt-20 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {others.map((p, i) => (
              <li key={p.id} className="group" data-reveal style={{ ["--i" as string]: i % 3 }}>
                <div className="aspect-[16/10] overflow-hidden bubble border border-line"><Cover p={p} /></div>
                <p className="eyebrow mt-5 text-teal-ink">{p.category}</p>
                <h3 className="mt-2 text-[22px] font-bold text-ink">{p.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-muted">{p.summary}</p>
                {p.tech_stack.length > 0 && <p className="mt-3 font-mono text-[12px] text-muted">{p.tech_stack.join(" · ")}</p>}
                <div className="mt-5"><ProjectCta p={p} /></div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
