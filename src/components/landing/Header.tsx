"use client";

import { useEffect, useState } from "react";
import { Logo } from "@/components/ui/Logo";
import { ArrowRight } from "@/components/ui/icons";
import { NAV } from "@/lib/nav";


export default function Header({ brand, logoUrl }: { brand: string; logoUrl: string | null }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<string>("");

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    // highlight the nav item of the section in view
    const ids = NAV.map((n) => n.href.slice(1));
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive("#" + e.target.id)),
      { rootMargin: "-45% 0px -50% 0px" }
    );
    ids.forEach((id) => { const el = document.getElementById(id); if (el) io.observe(el); });
    return () => { window.removeEventListener("scroll", onScroll); io.disconnect(); };
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const solid = scrolled || open;

  return (
    <>
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-[background-color,border-color,box-shadow] duration-300 ${
        solid ? "border-b border-line bg-paper/90 shadow-[0_1px_0_rgba(13,24,24,0.04)] backdrop-blur-md" : "border-b border-line/60 bg-paper/95 backdrop-blur-sm"
      }`}
    >
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:bg-teal focus:px-3 focus:py-2 focus:text-ink">
        본문 바로가기
      </a>
      <div className="container-x flex h-[68px] items-center justify-between">
        <a href="#top" aria-label={`${brand} 홈`} onClick={() => setOpen(false)}>
          <Logo brand={brand} logoUrl={logoUrl} />
        </a>

        <nav aria-label="주요 메뉴" className="hidden md:block">
          <ul className="flex items-center gap-1">
            {NAV.map((n) => (
              <li key={n.href}>
                <a
                  href={n.href}
                  className={`relative px-3.5 py-2 text-[15px] font-medium transition-colors ${
                    active === n.href ? "text-teal-ink" : "text-text/75 hover:text-ink"
                  }`}
                >
                  {n.label}
                  <span
                    className={`absolute inset-x-3.5 -bottom-0.5 h-[2px] bg-teal-deep transition-transform duration-300 origin-left ${
                      active === n.href ? "scale-x-100" : "scale-x-0"
                    }`}
                  />
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          <span className="hidden sm:block">
            <a href="#contact" className="btn-primary-dark !py-2.5 !text-[14px]">
              프로젝트 문의 <ArrowRight className="arrow" />
            </a>
          </span>
          <button
            type="button"
            className="relative grid h-10 w-10 place-items-center text-ink md:hidden"
            aria-label={open ? "메뉴 닫기" : "메뉴 열기"}
            aria-expanded={open}
            aria-controls="mobile-nav"
            onClick={() => setOpen((v) => !v)}
          >
            <span className={`absolute h-[2px] w-5 bg-current transition-transform duration-300 ${open ? "rotate-45" : "-translate-y-[6px]"}`} />
            <span className={`absolute h-[2px] w-5 bg-current transition-opacity duration-200 ${open ? "opacity-0" : ""}`} />
            <span className={`absolute h-[2px] w-5 bg-current transition-transform duration-300 ${open ? "-rotate-45" : "translate-y-[6px]"}`} />
          </button>
        </div>
      </div>

    </header>

    {/* Mobile navigation */}
    <div
      id="mobile-nav"
      className={`md:hidden fixed inset-x-0 top-[68px] bottom-0 z-40 overflow-y-auto bg-paper transition-[opacity,visibility] duration-300 ${
        open ? "visible opacity-100" : "invisible opacity-0"
      }`}
    >
      <nav aria-label="모바일 메뉴" className="container-x pt-6">
        <ul>
          {NAV.map((n, i) => (
            <li key={n.href} className="border-b border-line">
              <a
                href={n.href}
                onClick={() => setOpen(false)}
                className={`flex items-center justify-between py-5 text-2xl font-semibold text-ink transition-[transform,opacity] duration-500 ${
                  open ? "translate-x-0 opacity-100" : "-translate-x-4 opacity-0"
                }`}
                style={{ transitionDelay: open ? `${80 + i * 50}ms` : "0ms" }}
              >
                {n.label}
                <span className="font-mono text-xs text-teal-ink">0{i + 1}</span>
              </a>
            </li>
          ))}
        </ul>
        <a href="#contact" onClick={() => setOpen(false)} className="btn-primary-dark mt-8 w-full">
          프로젝트 문의하기 <ArrowRight className="arrow" />
        </a>
      </nav>
    </div>
    </>
  );
}
