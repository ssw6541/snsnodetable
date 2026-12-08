export type LinkItem = { label: string; href: string };
export type TextItem = { title: string; description: string };

export interface SiteSettings {
  brand_name: string;
  logo_url: string | null;
  tagline: string | null;
  operator_name: string | null;
  contact_email: string | null;
  copyright_text: string | null;
  seo_title: string;
  seo_description: string;
  seo_keywords: string[];
  og_image_url: string | null;
  google_site_verification: string | null;
  naver_site_verification: string | null;
  deploy_requested_at?: string | null;
  deploy_request_status?: "requested" | "failed" | null;
  deploy_request_error?: string | null;
  updated_at?: string;
}

export interface HeroContent {
  eyebrow: string;
  title: string;
  titleAccent: string;
  subtitle: string;
  primaryCta: LinkItem;
  secondaryCta: LinkItem;
  imageUrl?: string | null;
  imageAlt?: string | null;
}

export interface AboutContent {
  eyebrow: string;
  heading: string;
  operatorName: string;
  operatorRole: string;
  bio: string;
  profileImageUrl?: string | null;
  expertise: string[];
  capabilities: TextItem[];
  philosophy: string;
  links: LinkItem[];
}

export interface SocialContent {
  eyebrow: string;
  heading: string;
  description: string;
  platforms: string[];
  note: string;
}

export interface ListContent {
  eyebrow: string;
  heading: string;
  description: string;
  items: TextItem[];
}

export interface ContactContent {
  eyebrow: string;
  heading: string;
  description: string;
  serviceOptions: string[];
  privacyNotice: string;
}

export interface SectionMap {
  hero: HeroContent;
  about: AboutContent;
  social: SocialContent;
  benefits: ListContent;
  workflow: ListContent;
  faq: ListContent;
  contact: ContactContent;
}
export type SectionKey = keyof SectionMap;

export interface SectionRow<K extends SectionKey = SectionKey> {
  key: K;
  content: SectionMap[K];
  is_published: boolean;
  updated_at?: string;
}

export interface Service {
  id: string;
  title: string;
  subtitle: string | null;
  description: string;
  icon: string;
  image_url: string | null;
  is_published: boolean;
  sort_order: number;
}

export interface PortfolioProject {
  id: string;
  title: string;
  category: string | null;
  summary: string;
  description: string;
  tech_stack: string[];
  tags: string[];
  image_url: string | null;
  image_alt: string | null;
  service_url: string | null;
  cta_label: string;
  is_featured: boolean;
  is_published: boolean;
  sort_order: number;
}

export interface SocialLink {
  id: string;
  platform: string;
  label: string;
  url: string;
  is_published: boolean;
  sort_order: number;
}

export interface SiteContent {
  settings: SiteSettings;
  sections: { [K in SectionKey]: { content: SectionMap[K]; is_published: boolean } };
  services: Service[];
  projects: PortfolioProject[];
  socialLinks: SocialLink[];
  source: "supabase" | "defaults";
}
