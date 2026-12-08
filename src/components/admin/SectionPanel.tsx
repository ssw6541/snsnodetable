"use client";

import { useEffect, useState } from "react";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { DEFAULT_CONTENT } from "@/lib/default-content";
import type { AboutContent, ContactContent, HeroContent, ListContent, SectionKey, SectionMap, SocialContent } from "@/types/content";
import { ImageUpload, ItemsEditor, LinksEditor, NoticeBar, PanelHeader, SAVED_MSG, TagsInput, TextArea, TextInput, Toggle, type Notice } from "./fields";

const ALWAYS_ON: SectionKey[] = ["hero", "contact"];

const META: Record<SectionKey, { title: string; description: string }> = {
  hero: { title: "Hero", description: "첫 화면의 메인 카피, 서브 카피, CTA, 대표 이미지" },
  about: { title: "About", description: "운영자 소개, 프로필 이미지, 전문 분야, 철학, 외부 링크" },
  social: { title: "Social Integration", description: "연계 플랫폼 목록과 안내 문구" },
  benefits: { title: "Benefits", description: "소셜 매시업의 장점 목록" },
  workflow: { title: "Process", description: "제작 진행 절차 (단계별 제목·설명)" },
  faq: { title: "FAQ", description: "자주 묻는 질문 (질문·답변)" },
  contact: { title: "Contact", description: "문의 섹션 문구, 희망 서비스 선택지, 개인정보 안내" },
};

export default function SectionPanel<K extends SectionKey>({ sectionKey }: { sectionKey: K }) {
  const [content, setContent] = useState<SectionMap[K] | null>(null);
  const [published, setPublished] = useState(true);
  const [notice, setNotice] = useState<Notice>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setContent(null);
    setNotice(null);
    getBrowserSupabase().from("site_sections").select("content, is_published").eq("key", sectionKey).maybeSingle().then(({ data, error }) => {
      if (error) return setNotice({ kind: "error", text: `불러오기 실패: ${error.message}` });
      const def = DEFAULT_CONTENT.sections[sectionKey];
      setContent({ ...def.content, ...((data?.content as object) ?? {}) } as SectionMap[K]);
      setPublished(data ? data.is_published : def.is_published);
      if (!data) setNotice({ kind: "info", text: "DB에 저장된 값이 없어 기본값을 표시합니다. 저장하면 DB에 생성됩니다." });
    });
  }, [sectionKey]);

  async function save() {
    if (!content) return;
    setSaving(true);
    const { error } = await getBrowserSupabase()
      .from("site_sections")
      .upsert({ key: sectionKey, content, is_published: ALWAYS_ON.includes(sectionKey) ? true : published }, { onConflict: "key" });
    setSaving(false);
    setNotice(error ? { kind: "error", text: `저장 실패: ${error.message}` } : { kind: "ok", text: SAVED_MSG });
  }

  const meta = META[sectionKey];
  const patch = (p: Partial<SectionMap[K]>) => setContent((c) => (c ? { ...c, ...p } : c));

  return (
    <div>
      <PanelHeader title={meta.title} description={meta.description}>
        <div className="flex items-center gap-4">
          {!ALWAYS_ON.includes(sectionKey) && <Toggle label="공개" checked={published} onChange={setPublished} />}
          <button type="button" className="btn-primary-dark !py-2 !text-[14px]" disabled={!content || saving} onClick={save}>{saving ? "저장 중…" : "저장"}</button>
        </div>
      </PanelHeader>
      <div className="mt-5"><NoticeBar notice={notice} /></div>
      {content && (
        <div className="mt-6 grid gap-5">
          {sectionKey === "hero" && <HeroEditor c={content as HeroContent} patch={patch as (p: Partial<HeroContent>) => void} />}
          {sectionKey === "about" && <AboutEditor c={content as AboutContent} patch={patch as (p: Partial<AboutContent>) => void} />}
          {sectionKey === "social" && <SocialEditor c={content as SocialContent} patch={patch as (p: Partial<SocialContent>) => void} />}
          {(sectionKey === "benefits" || sectionKey === "workflow" || sectionKey === "faq") && (
            <ListEditor c={content as ListContent} patch={patch as (p: Partial<ListContent>) => void} faq={sectionKey === "faq"} />
          )}
          {sectionKey === "contact" && <ContactEditor c={content as ContactContent} patch={patch as (p: Partial<ContactContent>) => void} />}
        </div>
      )}
    </div>
  );
}

function HeroEditor({ c, patch }: { c: HeroContent; patch: (p: Partial<HeroContent>) => void }) {
  return (
    <>
      <TextInput label="상단 라벨 (H1에 포함)" value={c.eyebrow} onChange={(v) => patch({ eyebrow: v })} hint="메인 키워드 ‘소셜 매시업’을 포함하면 SEO에 유리합니다." />
      <div className="grid gap-5 md:grid-cols-2">
        <TextInput label="메인 카피 1행" value={c.title} onChange={(v) => patch({ title: v })} />
        <TextInput label="메인 카피 2행 (강조색)" value={c.titleAccent} onChange={(v) => patch({ titleAccent: v })} />
      </div>
      <TextArea label="서브 카피" rows={2} value={c.subtitle} onChange={(v) => patch({ subtitle: v })} />
      <div className="grid gap-5 md:grid-cols-2">
        <TextInput label="주 버튼 문구" value={c.primaryCta.label} onChange={(v) => patch({ primaryCta: { ...c.primaryCta, label: v } })} />
        <TextInput label="주 버튼 링크" value={c.primaryCta.href} onChange={(v) => patch({ primaryCta: { ...c.primaryCta, href: v } })} hint="#works, #contact 또는 https://…" />
        <TextInput label="보조 버튼 문구" value={c.secondaryCta.label} onChange={(v) => patch({ secondaryCta: { ...c.secondaryCta, label: v } })} />
        <TextInput label="보조 버튼 링크" value={c.secondaryCta.href} onChange={(v) => patch({ secondaryCta: { ...c.secondaryCta, href: v } })} />
      </div>
      <ImageUpload label="대표 이미지 (연결 그래픽 중앙 브라우저 창에 표시, 4:3 권장)" folder="hero" value={c.imageUrl} onChange={(v) => patch({ imageUrl: v })} />
      <TextInput label="대표 이미지 대체 텍스트 (alt)" value={c.imageAlt} onChange={(v) => patch({ imageAlt: v })} />
    </>
  );
}

function AboutEditor({ c, patch }: { c: AboutContent; patch: (p: Partial<AboutContent>) => void }) {
  return (
    <>
      <div className="grid gap-5 md:grid-cols-2">
        <TextInput label="라벨" value={c.eyebrow} onChange={(v) => patch({ eyebrow: v })} />
        <TextInput label="섹션 제목" value={c.heading} onChange={(v) => patch({ heading: v })} />
        <TextInput label="운영자 이름" value={c.operatorName} onChange={(v) => patch({ operatorName: v })} />
        <TextInput label="역할 / 직함" value={c.operatorRole} onChange={(v) => patch({ operatorRole: v })} />
      </div>
      <TextArea label="운영자 소개" rows={5} value={c.bio} onChange={(v) => patch({ bio: v })} hint="사실에 근거한 경력·학력만 입력하세요." />
      <ImageUpload label="프로필 이미지 (4:5 권장)" folder="profile" value={c.profileImageUrl} onChange={(v) => patch({ profileImageUrl: v })} />
      <TagsInput label="주요 전문 분야" value={c.expertise} onChange={(v) => patch({ expertise: v })} />
      <ItemsEditor label="역량 (웹 제작 / SNS 연계 / 콘텐츠 자동화 등)" items={c.capabilities} onChange={(v) => patch({ capabilities: v })} />
      <TextArea label="프로젝트 운영 철학" rows={2} value={c.philosophy} onChange={(v) => patch({ philosophy: v })} />
      <LinksEditor label="외부 SNS · 포트폴리오 링크" items={c.links} onChange={(v) => patch({ links: v })} />
    </>
  );
}

function SocialEditor({ c, patch }: { c: SocialContent; patch: (p: Partial<SocialContent>) => void }) {
  return (
    <>
      <div className="grid gap-5 md:grid-cols-2">
        <TextInput label="라벨" value={c.eyebrow} onChange={(v) => patch({ eyebrow: v })} />
        <TextInput label="섹션 제목" value={c.heading} onChange={(v) => patch({ heading: v })} />
      </div>
      <TextArea label="설명" rows={3} value={c.description} onChange={(v) => patch({ description: v })} />
      <TagsInput label="플랫폼 목록" value={c.platforms} onChange={(v) => patch({ platforms: v })} />
      <TextArea label="API 정책 안내 문구" rows={2} value={c.note} onChange={(v) => patch({ note: v })} />
    </>
  );
}

function ListEditor({ c, patch, faq }: { c: ListContent; patch: (p: Partial<ListContent>) => void; faq: boolean }) {
  return (
    <>
      <div className="grid gap-5 md:grid-cols-2">
        <TextInput label="라벨" value={c.eyebrow} onChange={(v) => patch({ eyebrow: v })} />
        <TextInput label="섹션 제목" value={c.heading} onChange={(v) => patch({ heading: v })} />
      </div>
      <TextArea label="설명" rows={2} value={c.description} onChange={(v) => patch({ description: v })} />
      <ItemsEditor label={faq ? "질문 목록" : "항목"} items={c.items} onChange={(v) => patch({ items: v })} titleLabel={faq ? "질문" : "제목"} descLabel={faq ? "답변" : "설명"} />
    </>
  );
}

function ContactEditor({ c, patch }: { c: ContactContent; patch: (p: Partial<ContactContent>) => void }) {
  return (
    <>
      <div className="grid gap-5 md:grid-cols-2">
        <TextInput label="라벨" value={c.eyebrow} onChange={(v) => patch({ eyebrow: v })} />
        <TextInput label="섹션 제목" value={c.heading} onChange={(v) => patch({ heading: v })} />
      </div>
      <TextArea label="설명" rows={2} value={c.description} onChange={(v) => patch({ description: v })} />
      <TagsInput label="희망 제작 서비스 선택지" value={c.serviceOptions} onChange={(v) => patch({ serviceOptions: v })} hint="쉼표로 구분. 서버 검증에는 즉시, 공개 폼의 선택지에는 재배포 후 반영됩니다." />
      <TextArea label="개인정보 수집·이용 안내" rows={3} value={c.privacyNotice} onChange={(v) => patch({ privacyNotice: v })} />
    </>
  );
}
