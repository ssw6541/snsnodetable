/** Canonical public origin, without trailing slash. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://snsnodetable.pages.dev").replace(/\/+$/, "");

/** Allow only http(s)/mailto/in-page links from admin-edited content (blocks javascript: etc.). */
export function safeHref(href: string | null | undefined): string | null {
  if (!href) return null;
  const h = href.trim();
  if (h.startsWith("#") || h.startsWith("/")) return h;
  if (/^(https?:|mailto:)/i.test(h)) return h;
  return null;
}
