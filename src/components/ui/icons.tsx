import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement>;
const base = (p: P) => ({
  width: 24,
  height: 24,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
  ...p,
});

/* ── Service icons (keys stored in services.icon) ─────────────────────────── */
export const SERVICE_ICONS = {
  mashup: (p: P) => (
    <svg {...base(p)}>
      <circle cx="5" cy="6" r="2" /><circle cx="19" cy="6" r="2" /><circle cx="5" cy="18" r="2" /><circle cx="19" cy="18" r="2" />
      <rect x="9" y="9" width="6" height="6" rx="1" />
      <path d="M6.5 7.5 9 9.5M17.5 7.5 15 9.5M6.5 16.5 9 14.5M17.5 16.5 15 14.5" />
    </svg>
  ),
  landing: (p: P) => (
    <svg {...base(p)}>
      <rect x="3" y="4" width="18" height="16" rx="1" /><path d="M3 8h18M7 12h6M7 15h10" />
    </svg>
  ),
  portfolio: (p: P) => (
    <svg {...base(p)}>
      <rect x="3" y="3" width="8" height="8" rx="1" /><rect x="13" y="3" width="8" height="5" rx="1" />
      <rect x="13" y="10" width="8" height="11" rx="1" /><rect x="3" y="13" width="8" height="8" rx="1" />
    </svg>
  ),
  automation: (p: P) => (
    <svg {...base(p)}>
      <path d="M4 12a8 8 0 0 1 13.7-5.6L20 9" /><path d="M20 4v5h-5" />
      <path d="M20 12a8 8 0 0 1-13.7 5.6L4 15" /><path d="M4 20v-5h5" />
    </svg>
  ),
  seo: (p: P) => (
    <svg {...base(p)}>
      <circle cx="10.5" cy="10.5" r="6.5" /><path d="m20 20-4.7-4.7M7.5 12l2-2 1.5 1.5 2.5-3" />
    </svg>
  ),
  manage: (p: P) => (
    <svg {...base(p)}>
      <path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0" />
      <circle cx="16" cy="6" r="2" /><circle cx="10" cy="12" r="2" /><circle cx="18" cy="18" r="2" />
    </svg>
  ),
  globe: (p: P) => (
    <svg {...base(p)}>
      <circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
    </svg>
  ),
  code: (p: P) => (
    <svg {...base(p)}>
      <path d="m8 8-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14" />
    </svg>
  ),
} as const;
export type ServiceIconKey = keyof typeof SERVICE_ICONS;
export const SERVICE_ICON_KEYS = Object.keys(SERVICE_ICONS) as ServiceIconKey[];

export function ServiceIcon({ name, ...p }: { name: string } & P) {
  const Icon = SERVICE_ICONS[(name as ServiceIconKey) in SERVICE_ICONS ? (name as ServiceIconKey) : "mashup"];
  return <Icon {...p} />;
}

/* ── Simplified platform glyphs (not official logos) ───────────────────────── */
export function PlatformGlyph({ name, ...p }: { name: string } & P) {
  const n = name.toLowerCase();
  if (n.includes("instagram"))
    return (<svg {...base(p)}><rect x="4" y="4" width="16" height="16" rx="4.5" /><circle cx="12" cy="12" r="3.6" /><circle cx="16.8" cy="7.2" r="0.6" fill="currentColor" /></svg>);
  if (n.includes("threads"))
    return (<svg {...base(p)}><path d="M16.5 8.5C15.6 6.3 13.9 5 11.8 5 8.6 5 6.5 7.8 6.5 12s2.1 7 5.3 7c2.7 0 4.7-1.6 4.7-4 0-2.1-1.7-3.3-4.2-3.3-2 0-3.3.9-3.3 2.2 0 1.2 1 1.9 2.3 1.9 2.3 0 3.4-1.9 3.4-5" /></svg>);
  if (n.includes("youtube"))
    return (<svg {...base(p)}><rect x="3" y="6" width="18" height="12" rx="3.5" /><path d="m10.5 9.5 4 2.5-4 2.5z" fill="currentColor" /></svg>);
  if (n === "x" || n.includes("twitter"))
    return (<svg {...base(p)}><path d="M5 5l14 14M19 5 5 19" /></svg>);
  if (n.includes("naver") || n.includes("블로그") || n.includes("blog"))
    return (<svg {...base(p)}><rect x="4" y="4" width="16" height="16" rx="2" /><path d="M9 16V8l6 8V8" /></svg>);
  if (n.includes("facebook"))
    return (<svg {...base(p)}><circle cx="12" cy="12" r="8.5" /><path d="M13.5 20.5V11h2.5M13.5 13.5h2.8M16.5 7.2h-1.6c-.8 0-1.4.6-1.4 1.4V11" /></svg>);
  if (n.includes("tiktok"))
    return (<svg {...base(p)}><path d="M14 4v10.5a3.5 3.5 0 1 1-3.5-3.5" /><path d="M14 4c.4 2.3 2 3.8 4.5 4" /></svg>);
  if (n.includes("github"))
    return (<svg {...base(p)}><path d="M9 19c-4 1.3-4-2-5.5-2.5M14.5 21v-3.2c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1-.3-3.4 1.3a11.6 11.6 0 0 0-6 0C6.3 3.1 5.3 3.4 5.3 3.4a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 3.9 9.8c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21" /></svg>);
  if (n.includes("mail") || n.includes("email"))
    return (<svg {...base(p)}><rect x="3" y="5" width="18" height="14" rx="1.5" /><path d="m3.5 6 8.5 7 8.5-7" /></svg>);
  if (n.includes("web") || n.includes("site") || n.includes("웹"))
    return SERVICE_ICONS.globe(p);
  return SERVICE_ICONS.globe(p);
}

export function ArrowRight(p: P) {
  return (<svg {...base({ width: 16, height: 16, strokeWidth: 2, ...p })}><path d="M5 12h14M13 6l6 6-6 6" /></svg>);
}
export function ArrowUpRight(p: P) {
  return (<svg {...base({ width: 16, height: 16, strokeWidth: 2, ...p })}><path d="M7 17 17 7M8 7h9v9" /></svg>);
}
export function Plus(p: P) {
  return (<svg {...base({ width: 18, height: 18, strokeWidth: 2, ...p })}><path d="M12 5v14M5 12h14" /></svg>);
}
