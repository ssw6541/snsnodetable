import { PlatformGlyph } from "@/components/ui/icons";

/**
 * Key-figure band under the hero (layout after the reference's stats strip).
 * Every number is derived from the site's own content — no invented
 * customer counts or performance metrics.
 */
export default function StatsBand({
  serviceCount, platforms, stepCount,
}: { serviceCount: number; platforms: string[]; stepCount: number }) {
  const stats = [
    { label: "제작 서비스 영역", value: serviceCount, unit: "개" },
    { label: "연계 가능한 플랫폼", value: platforms.length, unit: "종" },
    { label: "상담부터 운영까지", value: stepCount, unit: "단계" },
  ].filter((s) => s.value > 0);

  return (
    <section aria-label="Snsnodetable 한눈에 보기" className="relative z-10">
      <div className="container-x relative -mt-14 sm:-mt-16">
        <ul className="bubble grid border border-line bg-paper shadow-[0_24px_60px_-32px_rgba(13,24,24,0.35)] sm:grid-cols-3">
          {stats.map((s, i) => (
            <li
              key={s.label}
              className="flex flex-col items-center justify-center gap-1 border-line px-6 py-7 text-center max-sm:[&:not(:first-child)]:border-t sm:py-9 sm:[&:not(:first-child)]:border-l"
              data-reveal
              style={{ ["--i" as string]: i }}
            >
              <span className="text-[15px] font-medium text-muted">{s.label}</span>
              <span className="text-[38px] font-bold leading-none tracking-[-0.04em] text-ink sm:text-[44px]">
                {s.value}
                <span className="ml-1 text-[18px] font-semibold tracking-normal text-teal-ink">{s.unit}</span>
              </span>
            </li>
          ))}
        </ul>

        {platforms.length > 0 && (
          <div className="flex flex-wrap items-center justify-center gap-x-7 gap-y-3 py-10 text-muted">
            <span className="eyebrow text-muted/70">Connects with</span>
            {platforms.map((p) => (
              <span key={p} className="inline-flex items-center gap-2 text-[14px] font-medium transition-colors hover:text-teal-ink">
                <PlatformGlyph name={p} className="h-4 w-4" /> {p}
              </span>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
