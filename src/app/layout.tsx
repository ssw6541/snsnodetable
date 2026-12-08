import type { Metadata, Viewport } from "next";
import "@/styles/globals.css";
import { getSiteContent } from "@/lib/content";
import { SITE_URL } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  const { settings: s } = await getSiteContent();
  const google = s.google_site_verification || process.env.GOOGLE_SITE_VERIFICATION || undefined;
  const naver = s.naver_site_verification || process.env.NAVER_SITE_VERIFICATION || undefined;
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: s.seo_title, template: `%s | ${s.brand_name}` },
    description: s.seo_description,
    keywords: s.seo_keywords,
    applicationName: s.brand_name,
    authors: [{ name: s.operator_name || s.brand_name }],
    alternates: { canonical: "/" },
    openGraph: {
      type: "website",
      locale: "ko_KR",
      url: "/",
      siteName: s.brand_name,
      title: s.seo_title,
      description: s.seo_description,
      ...(s.og_image_url ? { images: [{ url: s.og_image_url, width: 1200, height: 630, alt: s.seo_title }] } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: s.seo_title,
      description: s.seo_description,
      ...(s.og_image_url ? { images: [s.og_image_url] } : {}),
    },
    robots: { index: true, follow: true },
    verification: {
      ...(google ? { google } : {}),
      ...(naver ? { other: { "naver-site-verification": naver } } : {}),
    },
  };
}

export const viewport: Viewport = {
  themeColor: "#0b1a20",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <head>
        {/* Marks JS availability so scroll-reveal never hides content from crawlers / no-JS users */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
        <link rel="preconnect" href="https://cdn.jsdelivr.net" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
