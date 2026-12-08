import { getSiteContent } from "@/lib/content";
import { SITE_URL } from "@/lib/site";
import Header from "@/components/landing/Header";
import Hero from "@/components/landing/Hero";
import About from "@/components/landing/About";
import Services from "@/components/landing/Services";
import SocialIntegration from "@/components/landing/SocialIntegration";
import Works from "@/components/landing/Works";
import Benefits from "@/components/landing/Benefits";
import Workflow from "@/components/landing/Workflow";
import Faq from "@/components/landing/Faq";
import Contact from "@/components/landing/Contact";
import Footer from "@/components/landing/Footer";
import RevealObserver from "@/components/landing/Reveal";
import StatsBand from "@/components/landing/StatsBand";
import ScrollTop from "@/components/landing/ScrollTop";
import ClosingCta from "@/components/landing/ClosingCta";

export default async function Home() {
  const data = await getSiteContent();
  const { settings: s, sections: sec } = data;

  const sameAs = data.socialLinks.map((l) => l.url).filter((u) => /^https?:/i.test(u));
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${SITE_URL}/#organization`,
        name: s.brand_name,
        url: `${SITE_URL}/`,
        logo: s.logo_url || `${SITE_URL}/icon.svg`,
        description: s.seo_description,
        ...(s.contact_email ? { email: s.contact_email } : {}),
        ...(sameAs.length ? { sameAs } : {}),
        knowsAbout: ["소셜 매시업", "SNS 연계 웹사이트", "SNS 콘텐츠 통합", "랜딩페이지 제작", "콘텐츠 자동화", "SEO"],
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: `${SITE_URL}/`,
        name: s.brand_name,
        inLanguage: "ko-KR",
        publisher: { "@id": `${SITE_URL}/#organization` },
      },
      {
        "@type": "ProfessionalService",
        "@id": `${SITE_URL}/#service`,
        name: `${s.brand_name} — 소셜 매시업 전문 웹 제작`,
        url: `${SITE_URL}/`,
        description: s.seo_description,
        provider: { "@id": `${SITE_URL}/#organization` },
        areaServed: "KR",
        hasOfferCatalog: {
          "@type": "OfferCatalog",
          name: "제작 서비스",
          itemListElement: data.services.map((sv) => ({
            "@type": "Offer",
            itemOffered: { "@type": "Service", name: sv.title, description: sv.description },
          })),
        },
      },
      ...(sec.faq.is_published && sec.faq.content.items.length
        ? [{
            "@type": "FAQPage",
            "@id": `${SITE_URL}/#faq`,
            mainEntity: sec.faq.content.items.map((f) => ({
              "@type": "Question",
              name: f.title,
              acceptedAnswer: { "@type": "Answer", text: f.description },
            })),
          }]
        : []),
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <Header brand={s.brand_name} logoUrl={s.logo_url} />
      <main id="main">
        <Hero c={sec.hero.content} />
        <StatsBand
          serviceCount={data.services.length}
          platforms={sec.social.content.platforms}
          stepCount={sec.workflow.is_published ? sec.workflow.content.items.length : 0}
        />
        {sec.about.is_published && <About c={sec.about.content} />}
        <Services services={data.services} />
        {sec.social.is_published && <SocialIntegration c={sec.social.content} />}
        <Works projects={data.projects} />
        {sec.benefits.is_published && <Benefits c={sec.benefits.content} />}
        {sec.workflow.is_published && <Workflow c={sec.workflow.content} />}
        {sec.faq.is_published && <Faq c={sec.faq.content} />}
        <ClosingCta />
        <Contact c={sec.contact.content} email={s.contact_email} />
      </main>
      <Footer s={s} links={data.socialLinks} />
      <RevealObserver />
      <ScrollTop />
    </>
  );
}
