/* eslint-disable @next/next/no-img-element */
import type { HeroContent } from "@/types/content";
import { ArrowRight, PlatformGlyph } from "@/components/ui/icons";
import { safeHref } from "@/lib/site";

const NODES = [
  { name: "Instagram", x: 12, y: 16 },
  { name: "Threads", x: 50, y: 5 },
  { name: "YouTube", x: 88, y: 16 },
  { name: "X", x: 92, y: 62 },
  { name: "네이버 블로그", x: 50, y: 95 },
  { name: "GitHub", x: 8, y: 62 },
];

function HeroGraph({ imageUrl, imageAlt }: { imageUrl?: string | null; imageAlt?: string | null }) {
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[560px]" role="img" aria-label="Instagram, Threads, YouTube, X, 네이버 블로그 콘텐츠가 하나의 독립 웹사이트로 연결되는 소셜 매시업 구조도">
      {/* connection lines */}
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {NODES.map((n, i) => (
          <g key={n.name}>
            <line x1={n.x} y1={n.y} x2="50" y2="50" stroke="rgba(255,255,255,0.12)" strokeWidth="0.3" vectorEffect="non-scaling-stroke" />
            <line
              x1={n.x} y1={n.y} x2="50" y2="50"
              stroke="#32e6e2" strokeWidth="1.5" vectorEffect="non-scaling-stroke"
              strokeDasharray="4 8" className="animate-dash"
              style={{ animationDelay: `${i * -0.27}s`, animationDuration: `${1.4 + (i % 3) * 0.3}s` }}
            />
          </g>
        ))}
      </svg>

      {/* pulse rings behind center */}
      <div className="absolute left-1/2 top-1/2 h-[58%] w-[58%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-teal/25 animate-pulse-soft" aria-hidden="true" />
      <div className="absolute left-1/2 top-1/2 h-[80%] w-[80%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-white/10" aria-hidden="true" />

      {/* center: the independent website */}
      <div className="absolute left-1/2 top-1/2 w-[46%] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-md border border-white/15 bg-ink-2 shadow-[0_30px_80px_-20px_rgba(50,230,226,0.35)]">
        <div className="flex items-center gap-1.5 border-b border-white/10 px-2.5 py-2">
          <span className="h-1.5 w-1.5 rounded-full bg-coral" />
          <span className="h-1.5 w-1.5 rounded-full bg-white/30" />
          <span className="h-1.5 w-1.5 rounded-full bg-white/30" />
          <span className="ml-1.5 truncate rounded-xs bg-white/5 px-1.5 py-0.5 font-mono text-[9px] text-white/60 sm:text-[10px]">your-brand.com</span>
        </div>
        {imageUrl ? (
          <img src={imageUrl} alt={imageAlt || "독립 웹사이트 예시 화면"} className="aspect-[4/3] w-full object-cover" />
        ) : (
          <div className="grid aspect-[4/3] grid-cols-3 gap-1.5 p-2.5" aria-hidden="true">
            <div className="col-span-3 mb-0.5 h-2.5 w-2/3 rounded-xs bg-teal/80" />
            <div className="col-span-3 mb-1 h-1.5 w-1/2 rounded-xs bg-white/25" />
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className={`rounded-xs ${i % 3 === 1 ? "bg-teal/25" : "bg-white/10"} animate-float`} style={{ animationDelay: `${i * 0.4}s` }} />
            ))}
          </div>
        )}
      </div>

      {/* platform nodes */}
      {NODES.map((n, i) => (
        <div
          key={n.name}
          className="absolute -translate-x-1/2 -translate-y-1/2"
          style={{ left: `${n.x}%`, top: `${n.y}%` }}
        >
          <div className="flex items-center gap-2 rounded-sm border border-white/15 bg-ink/90 px-2.5 py-1.5 text-white backdrop-blur-sm animate-float" style={{ animationDelay: `${i * 0.6}s` }}>
            <PlatformGlyph name={n.name} className="h-4 w-4 text-teal" />
            <span className="whitespace-nowrap text-[11px] font-medium sm:text-[12px]">{n.name}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function Hero({ c }: { c: HeroContent }) {
  return (
    <section id="top" className="relative overflow-hidden bg-ink text-white">
      <div className="absolute inset-0 grid-bg [mask-image:radial-gradient(ellipse_at_70%_40%,black_30%,transparent_75%)]" aria-hidden="true" />
      <div className="container-x relative grid items-center gap-12 pb-20 pt-32 md:pt-40 lg:grid-cols-[1.05fr_1fr] lg:gap-8 lg:pb-28">
        <div>
          {/* The eyebrow is part of the H1 so the main keyword (소셜 매시업) lives in the H1 text */}
          <h1>
            <span className="eyebrow block text-teal hero-in" style={{ ["--i" as string]: 0 }}>
              <span className="mr-2 inline-block h-2 w-2 bg-teal align-middle" />
              {c.eyebrow}
            </span>
            <span className="mt-6 block text-[40px] font-bold leading-[1.12] tracking-[-0.035em] sm:text-[56px] lg:text-[68px] hero-in" style={{ ["--i" as string]: 1 }}>
            {c.title}
            <br />
            <span className="text-teal">{c.titleAccent}</span>
            </span>
          </h1>
          <p className="mt-6 max-w-[540px] text-[17px] leading-relaxed text-white/70 sm:text-[19px] hero-in" style={{ ["--i" as string]: 2 }}>
            {c.subtitle}
          </p>
          <div className="mt-10 flex flex-wrap gap-3 hero-in" style={{ ["--i" as string]: 3 }}>
            <a href={safeHref(c.primaryCta.href) ?? "#works"} className="btn-primary">
              {c.primaryCta.label} <ArrowRight className="arrow" />
            </a>
            <a href={safeHref(c.secondaryCta.href) ?? "#contact"} className="btn-ghost">
              {c.secondaryCta.label}
            </a>
          </div>
        </div>
        <div className="hero-in" style={{ ["--i" as string]: 2 }}>
          <HeroGraph imageUrl={c.imageUrl} imageAlt={c.imageAlt} />
        </div>
      </div>

      {/* platform strip (Netlify-style logo band) */}
      <div className="relative border-t border-white/10">
        <div className="container-x flex flex-wrap items-center gap-x-8 gap-y-3 py-6 text-white/50">
          <span className="eyebrow text-white/40">Connects with</span>
          {["Instagram", "Threads", "YouTube", "X", "네이버 블로그", "Facebook", "TikTok", "GitHub"].map((p) => (
            <span key={p} className="inline-flex items-center gap-2 text-[14px] transition-colors hover:text-white">
              <PlatformGlyph name={p} className="h-4 w-4" /> {p}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
