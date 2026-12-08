import type { ListContent } from "@/types/content";
import SectionHeader from "./SectionHeader";

export default function Workflow({ c }: { c: ListContent }) {
  return (
    <section id="process" className="relative bg-paper py-24 sm:py-32">
      <div className="container-x">
        <SectionHeader index="06" eyebrow={c.eyebrow} heading={c.heading} description={c.description} />
        <ol className="relative mt-16 grid gap-0 md:grid-cols-3 lg:grid-cols-6">
          {c.items.map((s, i) => (
            <li key={s.title} className="relative border-l border-line pb-10 pl-8 md:border-l-0 md:border-t md:pb-0 md:pl-0 md:pr-6 md:pt-8 md:[&:nth-child(n+4)]:mt-10 lg:[&:nth-child(n+4)]:mt-0" data-reveal style={{ ["--i" as string]: i }}>
              <span className="absolute -left-[7px] top-0 h-3.5 w-3.5 border-2 border-teal-deep bg-paper md:-top-[7px] md:left-0" aria-hidden="true" />
              <span className="font-mono text-[13px] font-semibold text-teal-ink">STEP {String(i + 1).padStart(2, "0")}</span>
              <h3 className="mt-2 text-[19px] font-bold tracking-[-0.01em] text-ink">{s.title}</h3>
              <p className="mt-2 text-[14.5px] leading-relaxed text-muted">{s.description}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
