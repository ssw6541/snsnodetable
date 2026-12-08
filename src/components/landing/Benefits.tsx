import type { ListContent } from "@/types/content";
import SectionHeader from "./SectionHeader";

export default function Benefits({ c }: { c: ListContent }) {
  return (
    <section id="benefits" className="bg-paper-2 py-24 sm:py-32">
      <div className="container-x grid gap-12 lg:grid-cols-[380px_1fr] lg:gap-20">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <SectionHeader index="05" eyebrow={c.eyebrow} heading={c.heading} description={c.description} />
        </div>
        <ol className="border-t border-ink">
          {c.items.map((b, i) => (
            <li key={b.title} className="group grid grid-cols-[56px_1fr] gap-4 border-b border-line py-7 transition-colors sm:grid-cols-[80px_1fr_1.2fr] sm:gap-6" data-reveal="left" style={{ ["--i" as string]: i % 4 }}>
              <span className="font-mono text-[14px] text-teal-ink">{String(i + 1).padStart(2, "0")}</span>
              <h3 className="text-[19px] font-bold tracking-[-0.01em] text-ink transition-transform duration-300 group-hover:translate-x-1 sm:text-[21px]">{b.title}</h3>
              <p className="col-start-2 text-[15px] leading-relaxed text-muted sm:col-start-3">{b.description}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
