import type { ListContent } from "@/types/content";
import SectionHeader from "./SectionHeader";

export default function Workflow({ c }: { c: ListContent }) {
  return (
    <section id="process" className="relative bg-paper py-24 sm:py-32">
      <div className="container-x">
        <SectionHeader align="center" index="06" eyebrow={c.eyebrow} heading={c.heading} description={c.description} />
        <ol className="relative mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {c.items.map((s, i) => (
            <li
              key={s.title}
              className="group bubble relative border border-line bg-paper-2 p-7 transition-colors duration-300 hover:border-teal-deep hover:bg-paper sm:p-8"
              data-reveal
              style={{ ["--i" as string]: i % 3 }}
            >
              <span className="bubble-sm inline-block bg-ink px-3 py-1 font-mono text-[12.5px] font-semibold text-teal">
                #STEP {String(i + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-5 text-[20px] font-bold tracking-[-0.01em] text-ink">{s.title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-muted">{s.description}</p>
              <span className="absolute right-7 top-7 text-[40px] font-bold leading-none tracking-[-0.04em] text-line transition-colors duration-300 group-hover:text-teal/60 sm:right-8 sm:top-8" aria-hidden="true">
                {i + 1}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
