import type { ListContent } from "@/types/content";
import SectionHeader from "./SectionHeader";

export default function Benefits({ c }: { c: ListContent }) {
  return (
    <section id="benefits" className="bg-sky-tint py-24 sm:py-32">
      <div className="container-x">
        <SectionHeader align="center" index="05" eyebrow={c.eyebrow} heading={c.heading} description={c.description} />

        <ol className="mt-16 grid gap-5 md:grid-cols-2">
          {c.items.map((b, i) => (
            <li
              key={b.title}
              className="group bubble grid grid-cols-[72px_1fr] items-center gap-5 border-2 border-teal-deep/35 bg-paper px-6 py-7 transition-[border-color,transform] duration-300 hover:-translate-y-0.5 hover:border-teal-deep sm:grid-cols-[88px_1fr] sm:px-8 sm:py-8"
              data-reveal
              style={{ ["--i" as string]: i % 2 }}
            >
              <span className="bubble grid aspect-square w-full place-items-center bg-ink font-mono text-[22px] font-bold text-teal transition-colors duration-300 group-hover:bg-teal group-hover:text-ink sm:text-[26px]">
                {String(i + 1).padStart(2, "0")}
              </span>
              <div>
                <h3 className="text-[19px] font-bold tracking-[-0.01em] text-ink sm:text-[21px]">{b.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-muted">{b.description}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
