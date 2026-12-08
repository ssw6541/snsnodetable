export default function SectionHeader({
  eyebrow, heading, description, dark = false, index, align = "left",
}: { eyebrow: string; heading: string; description?: string; dark?: boolean; index?: string; align?: "left" | "center" }) {
  return (
    <div className={`max-w-[760px] ${align === "center" ? "mx-auto text-center" : ""}`}>
      <p className={`eyebrow ${dark ? "text-teal" : "text-teal-ink"}`} data-reveal>
        {index && <span className={`mr-3 ${dark ? "text-white/40" : "text-muted"}`}>{index}</span>}
        {eyebrow}
      </p>
      <h2 className={`mt-4 text-[30px] font-bold leading-[1.2] tracking-[-0.03em] sm:text-[40px] lg:text-[46px] ${dark ? "text-white" : "text-ink"}`} data-reveal style={{ ["--i" as string]: 1 }}>
        {heading}
      </h2>
      {description && (
        <p className={`mt-5 text-[17px] leading-relaxed ${dark ? "text-white/65" : "text-muted"}`} data-reveal style={{ ["--i" as string]: 2 }}>
          {description}
        </p>
      )}
    </div>
  );
}
