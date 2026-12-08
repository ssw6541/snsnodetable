"use client";

import { useState } from "react";
import type { SocialContent } from "@/types/content";
import SectionHeader from "./SectionHeader";
import { PlatformGlyph } from "@/components/ui/icons";

/** Typical connection patterns per platform. Final scope depends on each platform's API policy. */
const EXAMPLES: Record<string, string> = {
  instagram: "게시물·릴스 임베드, 프로필 연결, 갤러리형 아카이브",
  threads: "게시물 임베드, 대화형 콘텐츠 하이라이트",
  youtube: "영상·재생목록 임베드, 채널 연결, 영상 아카이브 페이지",
  x: "게시물 임베드, 공지·업데이트 타임라인",
  "네이버 블로그": "블로그 글 링크 아카이브, 검색 유입용 요약 페이지",
  facebook: "페이지 게시물 임베드, 이벤트 연결",
  tiktok: "숏폼 영상 임베드, 크리에이터 프로필 연결",
  github: "저장소·프로젝트 카드, 개발 활동 포트폴리오",
};
const example = (p: string) => EXAMPLES[p.toLowerCase()] ?? EXAMPLES[p] ?? "콘텐츠 링크 및 임베드 연결";

export default function SocialIntegration({ c }: { c: SocialContent }) {
  const [active, setActive] = useState(0);
  const n = c.platforms.length;
  const pos = (i: number) => {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    return { x: 50 + Math.cos(a) * 40, y: 50 + Math.sin(a) * 40 };
  };

  return (
    <section id="social" className="relative overflow-hidden bg-deep py-24 text-white sm:py-32">
      <div className="absolute inset-0 grid-bg" aria-hidden="true" />
      <div className="container-x relative">
        <SectionHeader dark index="03" eyebrow={c.eyebrow} heading={c.heading} description={c.description} />

        <div className="mt-14 grid items-center gap-12 lg:grid-cols-[1fr_1.1fr]">
          {/* platform list */}
          <ul className="flex flex-wrap gap-3" role="list">
            {c.platforms.map((p, i) => (
              <li key={p}>
                <button
                  type="button"
                  onMouseEnter={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  onClick={() => setActive(i)}
                  aria-pressed={active === i}
                  className={`bubble flex items-center gap-2.5 border px-5 py-3.5 text-left transition-[background-color,color,border-color,transform] duration-200 ${
                    active === i ? "-translate-y-0.5 border-teal bg-teal text-ink" : "border-white/15 bg-white/5 text-white/85 hover:border-teal/60 hover:bg-white/10"
                  }`}
                >
                  <PlatformGlyph name={p} className="h-5 w-5 shrink-0" />
                  <span className="text-[15px] font-semibold"><span className="mr-0.5 opacity-60">#</span>{p}</span>
                </button>
              </li>
            ))}
          </ul>

          {/* diagram */}
          <div>
            <div className="relative mx-auto aspect-square w-full max-w-[460px]">
              <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" aria-hidden="true">
                <circle cx="50" cy="50" r="40" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="0.3" />
                {c.platforms.map((p, i) => {
                  const { x, y } = pos(i);
                  const on = i === active;
                  return (
                    <line
                      key={p} x1={x} y1={y} x2="50" y2="50"
                      stroke={on ? "#32e6e2" : "rgba(255,255,255,0.14)"}
                      strokeWidth={on ? 0.8 : 0.3}
                      strokeDasharray={on ? "2 2" : undefined}
                      className={on ? "animate-dash" : ""}
                      style={{ transition: "stroke 0.3s" }}
                    />
                  );
                })}
              </svg>
              {c.platforms.map((p, i) => {
                const { x, y } = pos(i);
                const on = i === active;
                return (
                  <button
                    key={p}
                    type="button"
                    tabIndex={-1}
                    aria-hidden="true"
                    onMouseEnter={() => setActive(i)}
                    className={`absolute grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 place-items-center bubble-sm border transition-all duration-300 ${
                      on ? "scale-110 border-teal bg-teal text-ink" : "border-white/15 bg-ink-2 text-white/70"
                    }`}
                    style={{ left: `${x}%`, top: `${y}%` }}
                  >
                    <PlatformGlyph name={p} className="h-5 w-5" />
                  </button>
                );
              })}
              <div className="absolute left-1/2 top-1/2 grid h-[30%] w-[30%] -translate-x-1/2 -translate-y-1/2 place-items-center bubble border border-teal/50 bg-ink-2 text-center">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-widest text-teal">your site</p>
                  <p className="mt-1 text-[13px] font-bold">독립 웹사이트</p>
                </div>
              </div>
            </div>
            <div className="mx-auto mt-8 max-w-[460px] border-l-2 border-teal pl-4" aria-live="polite">
              <p className="font-mono text-[12px] uppercase tracking-widest text-teal">{c.platforms[active]} → website</p>
              <p className="mt-1 text-[16px] text-white/80">연결 예시: {example(c.platforms[active] ?? "")}</p>
            </div>
          </div>
        </div>

        <p className="mt-14 flex gap-3 border-t border-white/10 pt-6 text-[14px] leading-relaxed text-white/55">
          <span className="font-mono text-teal">NOTE</span>
          {c.note}
        </p>
      </div>
    </section>
  );
}
