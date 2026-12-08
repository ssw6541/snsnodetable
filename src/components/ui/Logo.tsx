/* eslint-disable @next/next/no-img-element */
export function LogoMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect width="64" height="64" rx="10" fill="currentColor" className="text-ink" />
      <g stroke="#32e6e2" strokeWidth="3.5" strokeLinecap="round">
        <path d="M17 18l15 14M47 18L32 32M17 46l15-14M47 46L32 32" />
      </g>
      <g fill="#32e6e2">
        <circle cx="15" cy="16" r="5" /><circle cx="49" cy="16" r="5" /><circle cx="15" cy="48" r="5" /><circle cx="49" cy="48" r="5" />
      </g>
      <rect x="25" y="25" width="14" height="14" rx="2" fill="#fff" />
    </svg>
  );
}

export function Logo({ brand, logoUrl, dark = false }: { brand: string; logoUrl?: string | null; dark?: boolean }) {
  if (logoUrl) return <img src={logoUrl} alt={brand} className="h-8 w-auto" />;
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark className={`h-8 w-8 ${dark ? "[&_rect:first-child]:fill-ink-3" : ""}`} />
      <span className={`text-[19px] font-bold tracking-[-0.02em] ${dark ? "text-white" : "text-ink"}`}>{brand}</span>
    </span>
  );
}
