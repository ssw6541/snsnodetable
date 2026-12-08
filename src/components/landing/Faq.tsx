import type { ListContent } from "@/types/content";
import SectionHeader from "./SectionHeader";
import { Plus } from "@/components/ui/icons";

export default function Faq({ c }: { c: ListContent }) {
  if (c.items.length === 0) return null;
  return (
    <section id="faq" className="bg-paper-2 py-24 sm:py-32">
      <div className="container-x grid gap-12 lg:grid-cols-[380px_1fr] lg:gap-20">
        <SectionHeader index="07" eyebrow={c.eyebrow} heading={c.heading} description={c.description || undefined} />
        <div className="border-t border-ink">
          {c.items.map((f, i) => (
            <details key={f.title} className="group border-b border-line" data-reveal style={{ ["--i" as string]: i % 4 }}>
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-6 text-[17px] font-semibold text-ink [&::-webkit-details-marker]:hidden">
                <span>{f.title}</span>
                <Plus className="shrink-0 text-teal-ink transition-transform duration-300 group-open:rotate-45" />
              </summary>
              <p className="pb-6 pr-10 text-[15.5px] leading-relaxed text-muted">{f.description}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
