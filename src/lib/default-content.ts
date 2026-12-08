import type { SiteContent } from "@/types/content";

/**
 * Fallback content used when Supabase is not configured at build time.
 * It mirrors supabase/seed.sql so local builds look identical to a freshly seeded DB.
 * Facts about the operator (education, career, numbers) are intentionally NOT invented —
 * they are meant to be filled in through /admin.
 */
export const DEFAULT_CONTENT: SiteContent = {
  source: "defaults",
  settings: {
    brand_name: "Snsnodetable",
    logo_url: null,
    tagline: "소셜 매시업 전문 웹 제작 스튜디오",
    operator_name: null,
    contact_email: null,
    copyright_text: null,
    seo_title: "소셜 매시업 전문 웹 제작 | Snsnodetable",
    seo_description:
      "Snsnodetable은 SNS 콘텐츠와 독립 웹사이트를 연결하는 소셜 매시업 전문 웹 제작 스튜디오입니다. 맞춤형 랜딩페이지, 소셜 포트폴리오 및 콘텐츠 자동화 서비스를 제공합니다.",
    seo_keywords: [
      "소셜 매시업",
      "소셜 매시업 전문 제작",
      "SNS 연계 웹사이트",
      "SNS 연계 랜딩페이지",
      "SNS 콘텐츠 통합",
      "SNS 콘텐츠 자동화",
      "맞춤형 웹사이트 제작",
      "소셜 포트폴리오",
    ],
    og_image_url: null,
    google_site_verification: null,
    naver_site_verification: null,
  },
  sections: {
    hero: {
      is_published: true,
      content: {
        eyebrow: "소셜 매시업 전문 웹 제작 스튜디오",
        title: "흩어진 소셜 콘텐츠를",
        titleAccent: "하나의 경험으로.",
        subtitle:
          "SNS, 콘텐츠, 브랜드를 연결하는 소셜 매시업 전문 웹 제작 스튜디오, Snsnodetable.",
        primaryCta: { label: "제작 사례 보기", href: "#works" },
        secondaryCta: { label: "프로젝트 문의하기", href: "#contact" },
        imageUrl: null,
        imageAlt: null,
      },
    },
    about: {
      is_published: true,
      content: {
        eyebrow: "About",
        heading: "SNS와 웹을 잇는 사람, 그리고 스튜디오",
        operatorName: "Snsnodetable 운영자",
        operatorRole: "Founder · Social Mashup Developer",
        bio: "Snsnodetable은 여러 소셜 플랫폼에 흩어진 콘텐츠를 하나의 독립 웹사이트로 엮는 소셜 매시업 웹 제작을 전문으로 합니다. 기획부터 디자인, 개발, 배포, 운영까지 한 사람이 끝까지 책임지는 구조로 작업합니다.",
        profileImageUrl: null,
        expertise: [
          "소셜 매시업 웹 설계",
          "Next.js 기반 웹 개발",
          "Supabase 데이터·인증",
          "SNS 콘텐츠 자동화",
          "검색엔진 최적화(SEO)",
          "다국어 웹 서비스",
        ],
        capabilities: [
          {
            title: "웹 제작 역량",
            description:
              "Next.js, React, TypeScript로 빠르고 검색엔진 친화적인 웹사이트를 만들고, 관리자 페이지까지 함께 설계합니다.",
          },
          {
            title: "SNS 연계 기술",
            description:
              "Instagram, YouTube, X, 블로그 등 플랫폼별 공개 정책 안에서 콘텐츠를 연결·임베드하는 구조를 설계합니다.",
          },
          {
            title: "콘텐츠 자동화",
            description:
              "반복되는 콘텐츠 가공과 발행 과정을 자동화해 운영에 드는 시간을 줄입니다.",
          },
        ],
        philosophy:
          "플랫폼은 바뀌어도 브랜드의 집은 남아야 합니다. 빌려 쓰는 SNS 계정이 아니라, 스스로 소유하는 웹 위에 콘텐츠를 모읍니다.",
        links: [],
      },
    },
    social: {
      is_published: true,
      content: {
        eyebrow: "Social Integration",
        heading: "모든 채널이 하나의 웹사이트로 모입니다",
        description:
          "각 플랫폼의 게시물, 영상, 글, 저장소를 독립 웹사이트의 맥락 안에서 다시 보여줍니다. 방문자는 한 곳에서 브랜드의 전체 이야기를 만납니다.",
        platforms: ["Instagram", "Threads", "YouTube", "X", "네이버 블로그", "Facebook", "TikTok", "GitHub"],
        note:
          "플랫폼별 API 정책과 계정 권한에 따라 연동 가능한 기능과 범위는 달라질 수 있습니다. 상담 단계에서 채널별 가능 범위를 먼저 확인합니다.",
      },
    },
    benefits: {
      is_published: true,
      content: {
        eyebrow: "Benefits",
        heading: "소셜 매시업이 만드는 변화",
        description: "채널을 늘리는 대신, 채널을 연결합니다.",
        items: [
          { title: "분산된 SNS 콘텐츠 통합", description: "여러 플랫폼에 흩어진 게시물과 영상을 하나의 흐름으로 정리합니다." },
          { title: "독립적인 브랜드 정체성", description: "플랫폼의 틀이 아닌 브랜드 고유의 디자인과 구조로 보여줍니다." },
          { title: "검색 노출 확대", description: "SNS 안에 갇힌 콘텐츠를 검색엔진이 읽을 수 있는 웹 문서로 전환합니다." },
          { title: "SNS ↔ 웹 방문자 연결", description: "각 채널의 팔로워를 웹사이트로, 웹 방문자를 다시 채널로 잇습니다." },
          { title: "운영 효율 개선", description: "한 번 만든 콘텐츠를 여러 곳에서 재사용하는 구조를 만듭니다." },
          { title: "플랫폼 의존도 감소", description: "알고리즘과 정책 변화에도 흔들리지 않는 자체 채널을 확보합니다." },
          { title: "확장 가능한 구조", description: "다국어, 커뮤니티, 자동화 기능으로 단계적으로 확장할 수 있습니다." },
        ],
      },
    },
    workflow: {
      is_published: true,
      content: {
        eyebrow: "Process",
        heading: "제작 진행 절차",
        description: "첫 상담부터 운영까지, 단계마다 확인하며 진행합니다.",
        items: [
          { title: "고객 상담", description: "운영 중인 채널과 목표, 일정과 예산 범위를 함께 확인합니다." },
          { title: "요구사항 분석", description: "연결할 플랫폼과 필요한 기능, 플랫폼 정책상 가능 범위를 정리합니다." },
          { title: "기획 및 UI/UX 설계", description: "정보 구조와 화면 흐름을 설계하고 디자인 방향을 확정합니다." },
          { title: "웹사이트 개발", description: "반응형 웹, 관리자 페이지, 필요한 연동 기능을 개발합니다." },
          { title: "검수 및 배포", description: "기기별 테스트와 SEO 점검 후 실제 주소로 배포합니다." },
          { title: "운영 및 유지보수", description: "콘텐츠 수정 방법을 안내하고 이후 운영을 지원합니다." },
        ],
      },
    },
    faq: {
      is_published: true,
      content: {
        eyebrow: "FAQ",
        heading: "자주 묻는 질문",
        description: "",
        items: [
          { title: "제작 비용은 어떻게 결정되나요?", description: "연결할 플랫폼 수, 페이지 구성, 관리자 기능과 자동화 범위에 따라 달라집니다. 상담 후 요구사항을 정리해 개별 견적을 안내드립니다." },
          { title: "제작 기간은 얼마나 걸리나요?", description: "프로젝트 규모와 자료 준비 상황에 따라 다릅니다. 요구사항 분석 단계에서 단계별 일정을 함께 정합니다." },
          { title: "기존 SNS 계정과 연결할 수 있나요?", description: "가능합니다. 다만 플랫폼별 API 정책과 계정 권한에 따라 연결 방식과 범위가 달라지므로 상담 시 먼저 확인합니다." },
          { title: "모바일 환경을 지원하나요?", description: "모든 결과물은 PC, 태블릿, 모바일에 맞춘 반응형으로 제작합니다." },
          { title: "제작 이후 내용을 직접 수정할 수 있나요?", description: "관리자 페이지를 함께 제공해 문구, 이미지, 사례 등을 코드 수정 없이 변경할 수 있습니다." },
          { title: "도메인 및 호스팅 설정도 지원하나요?", description: "도메인 연결과 배포 환경 설정을 지원합니다. 유료 서비스가 필요한 경우 사전에 안내드립니다." },
          { title: "콘텐츠 자동화 기능도 구축할 수 있나요?", description: "블로그·SNS 콘텐츠의 가공과 발행 과정 일부를 자동화할 수 있습니다. 범위는 사용하는 플랫폼의 정책에 따라 결정됩니다." },
        ],
      },
    },
    contact: {
      is_published: true,
      content: {
        eyebrow: "Contact",
        heading: "프로젝트를 이야기해 주세요",
        description:
          "운영 중인 채널과 만들고 싶은 웹사이트를 알려주시면, 검토 후 입력하신 이메일로 회신드립니다.",
        serviceOptions: [
          "Social Mashup",
          "Landing Page Development",
          "Social Portfolio",
          "Content Automation",
          "SEO & Digital Marketing",
          "Website Management",
          "기타 / 아직 모르겠어요",
        ],
        privacyNotice:
          "문의 응대를 위해 이름, 이메일, 회사·브랜드명, 문의 내용을 수집하며, 문의 처리 완료 후 1년간 보관 후 파기합니다. 동의를 거부할 수 있으나 이 경우 문의 접수가 제한됩니다.",
      },
    },
  },
  services: [
    { id: "svc-1", title: "Social Mashup", subtitle: "소셜 매시업", description: "서로 다른 SNS와 외부 플랫폼의 콘텐츠를 하나의 독립적인 웹 경험으로 통합합니다.", icon: "mashup", image_url: null, is_published: true, sort_order: 10 },
    { id: "svc-2", title: "Landing Page Development", subtitle: "랜딩페이지 제작", description: "개인, 창작자, 브랜드, 소상공인 및 기업을 위한 맞춤형 랜딩페이지를 제작합니다.", icon: "landing", image_url: null, is_published: true, sort_order: 20 },
    { id: "svc-3", title: "Social Portfolio", subtitle: "소셜 포트폴리오", description: "SNS 활동, 창작물, 프로젝트와 외부 링크를 하나로 묶는 포트폴리오 웹사이트를 만듭니다.", icon: "portfolio", image_url: null, is_published: true, sort_order: 30 },
    { id: "svc-4", title: "Content Automation", subtitle: "콘텐츠 자동화", description: "블로그와 SNS 콘텐츠의 생산, 가공, 발행 과정을 자동화하는 시스템을 구축합니다.", icon: "automation", image_url: null, is_published: true, sort_order: 40 },
    { id: "svc-5", title: "SEO & Digital Marketing", subtitle: "검색엔진 최적화", description: "검색엔진 최적화와 콘텐츠 마케팅으로 검색 유입 환경을 구축합니다.", icon: "seo", image_url: null, is_published: true, sort_order: 50 },
    { id: "svc-6", title: "Website Management", subtitle: "웹사이트 운영", description: "관리자 페이지, 콘텐츠 수정 및 웹사이트 운영을 지원합니다.", icon: "manage", image_url: null, is_published: true, sort_order: 60 },
  ],
  projects: [
    {
      id: "prj-tanuki",
      title: "TANUKI TABLE",
      category: "글로벌 미식 커뮤니티",
      summary:
        "국경 없는 미식회를 지향하며 다양한 언어권의 미식 애호가와 소셜 미디어를 연결하는 웹 플랫폼",
      description:
        "소셜 매시업, 다국어 지원, 커뮤니티 기능을 결합한 웹 애플리케이션입니다.",
      tech_stack: ["Next.js", "FastAPI", "Supabase"],
      tags: ["소셜 매시업", "다국어 지원", "커뮤니티", "웹 애플리케이션"],
      image_url: null,
      image_alt: "TANUKI TABLE 서비스 화면",
      service_url: null,
      cta_label: "서비스 방문",
      is_featured: true,
      is_published: true,
      sort_order: 10,
    },
  ],
  socialLinks: [],
};
