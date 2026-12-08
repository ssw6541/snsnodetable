import "server-only";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { DEFAULT_CONTENT } from "@/lib/default-content";
import type { PortfolioProject, SectionKey, Service, SiteContent, SiteSettings, SocialLink } from "@/types/content";

type Snapshot = {
  settings: Partial<SiteSettings> | null;
  sections: { key: string; content: object; is_published: boolean }[];
  services: Service[];
  projects: PortfolioProject[];
  socialLinks: SocialLink[];
};

let cache: SiteContent | null = null;

/**
 * Landing-page content for the static build.
 * scripts/fetch-content.mjs (npm "prebuild") snapshots published rows from Supabase into
 * .content/site-content.json; when that file is absent (no Supabase env) defaults are used.
 */
export async function getSiteContent(): Promise<SiteContent> {
  if (cache) return cache;
  const file = join(process.cwd(), ".content", "site-content.json");
  if (!existsSync(file)) {
    if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NODE_ENV === "production") {
      throw new Error("Supabase is configured but .content/site-content.json is missing. Run `npm run build` (prebuild fetches content).");
    }
    return (cache = DEFAULT_CONTENT);
  }
  const snap = JSON.parse(readFileSync(file, "utf8")) as Snapshot;

  const sections = structuredClone(DEFAULT_CONTENT.sections);
  for (const row of snap.sections ?? []) {
    const key = row.key as SectionKey;
    if (key in sections) {
      // shallow-merge so fields added later keep a sensible default
      (sections as Record<string, { content: object; is_published: boolean }>)[key] = {
        content: { ...sections[key].content, ...row.content },
        is_published: row.is_published,
      };
    }
  }
  return (cache = {
    source: "supabase",
    settings: { ...DEFAULT_CONTENT.settings, ...(snap.settings ?? {}) },
    sections,
    services: snap.services ?? [],
    projects: snap.projects ?? [],
    socialLinks: snap.socialLinks ?? [],
  });
}
