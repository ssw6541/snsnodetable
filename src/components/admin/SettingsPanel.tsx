"use client";

import { useEffect, useState } from "react";
import { getBrowserSupabase } from "@/lib/supabase/client";
import type { SiteSettings } from "@/types/content";
import { ImageUpload, NoticeBar, PanelHeader, SAVED_MSG, TagsInput, TextArea, TextInput, type Notice } from "./fields";

type Mode = "site" | "seo";

const SITE_FIELDS = ["brand_name", "logo_url", "tagline", "operator_name", "contact_email", "copyright_text"] as const;
const SEO_FIELDS = ["seo_title", "seo_description", "seo_keywords", "og_image_url", "google_site_verification", "naver_site_verification"] as const;

export default function SettingsPanel({ mode }: { mode: Mode }) {
  const [s, setS] = useState<SiteSettings | null>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getBrowserSupabase().from("site_settings").select("*").eq("id", 1).maybeSingle().then(({ data, error }) => {
      if (error) setNotice({ kind: "error", text: `불러오기 실패: ${error.message}` });
      else if (!data) setNotice({ kind: "error", text: "site_settings 행이 없습니다. supabase/seed.sql을 실행하세요." });
      else setS(data as SiteSettings);
    });
  }, []);

  const set = <K extends keyof SiteSettings>(k: K, v: SiteSettings[K]) => setS((p) => (p ? { ...p, [k]: v } : p));

  async function save() {
    if (!s) return;
    const keys = mode === "site" ? SITE_FIELDS : SEO_FIELDS;
    const patch: Record<string, unknown> = {};
    for (const k of keys) {
      const v = s[k];
      patch[k] = typeof v === "string" ? v.trim() || null : v;
    }
    if (mode === "site" && !patch.brand_name) return setNotice({ kind: "error", text: "브랜드명은 비워둘 수 없습니다." });
    if (mode === "site" && patch.contact_email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(patch.contact_email)))
      return setNotice({ kind: "error", text: "연락처 이메일 형식이 올바르지 않습니다." });
    if (mode === "seo" && (!patch.seo_title || !patch.seo_description)) return setNotice({ kind: "error", text: "사이트 제목과 설명은 필수입니다." });
    setSaving(true);
    const { error } = await getBrowserSupabase().from("site_settings").update(patch).eq("id", 1);
    setSaving(false);
    setNotice(error ? { kind: "error", text: `저장 실패: ${error.message}` } : { kind: "ok", text: SAVED_MSG });
  }

  const saveBtn = (
    <button type="button" className="btn-primary-dark !py-2 !text-[14px]" disabled={!s || saving} onClick={save}>
      {saving ? "저장 중…" : "저장"}
    </button>
  );

  if (!s) return (<div><PanelHeader title={mode === "site" ? "Site Settings" : "SEO"} /><div className="mt-5"><NoticeBar notice={notice ?? { kind: "info", text: "불러오는 중…" }} /></div></div>);

  return (
    <div>
      {mode === "site" ? (
        <PanelHeader title="Site Settings" description="브랜드명, 로고, 기본 연락처와 푸터 정보">{saveBtn}</PanelHeader>
      ) : (
        <PanelHeader title="SEO" description="검색엔진에 노출되는 사이트 제목·설명·키워드와 소유권 확인 값">{saveBtn}</PanelHeader>
      )}
      <div className="mt-5"><NoticeBar notice={notice} /></div>

      {mode === "site" ? (
        <div className="mt-6 grid gap-5 md:grid-cols-2">
          <TextInput label="브랜드명 *" value={s.brand_name} maxLength={60} onChange={(v) => set("brand_name", v)} />
          <TextInput label="태그라인" value={s.tagline} onChange={(v) => set("tagline", v)} hint="푸터의 브랜드 소개 문구" />
          <TextInput label="운영자 이름" value={s.operator_name} onChange={(v) => set("operator_name", v)} hint="푸터·개인정보 처리방침에 표시. 비우면 표시하지 않음" />
          <TextInput label="연락처 이메일" type="email" value={s.contact_email} onChange={(v) => set("contact_email", v)} hint="공개 페이지에 표시됨. 비우면 표시하지 않음" />
          <TextInput label="저작권 문구" value={s.copyright_text} onChange={(v) => set("copyright_text", v)} hint="비우면 “© 연도 브랜드명. All rights reserved.”" />
          <div className="md:col-span-2"><ImageUpload label="로고 이미지" folder="brand" value={s.logo_url} onChange={(v) => set("logo_url", v)} /></div>
        </div>
      ) : (
        <div className="mt-6 grid gap-5">
          <TextInput label="사이트 제목 (title) *" value={s.seo_title} maxLength={70} onChange={(v) => set("seo_title", v)} hint={`${s.seo_title.length}자 · 메인 키워드 ‘소셜 매시업’을 앞쪽에 두는 것을 권장 (권장 60자 이내)`} />
          <TextArea label="사이트 설명 (meta description) *" rows={3} maxLength={200} value={s.seo_description} onChange={(v) => set("seo_description", v)} hint={`${s.seo_description.length}자 · 권장 80~160자`} />
          <TagsInput label="검색 키워드 (meta keywords)" value={s.seo_keywords} onChange={(v) => set("seo_keywords", v)} />
          <ImageUpload label="공유 이미지 (Open Graph, 1200×630 권장)" folder="seo" value={s.og_image_url} onChange={(v) => set("og_image_url", v)} />
          <div className="grid gap-5 md:grid-cols-2">
            <TextInput label="Google 사이트 소유권 확인 값" value={s.google_site_verification} onChange={(v) => set("google_site_verification", v.replace(/.*content="([^"]+)".*/, "$1"))} hint='Search Console의 HTML 태그 content 값 (태그 전체를 붙여넣어도 값만 추출)' />
            <TextInput label="네이버 사이트 소유권 확인 값" value={s.naver_site_verification} onChange={(v) => set("naver_site_verification", v.replace(/.*content="([^"]+)".*/, "$1"))} hint="서치어드바이저 HTML 태그의 content 값" />
          </div>
          {!s.seo_title.includes("소셜 매시업") && <NoticeBar notice={{ kind: "info", text: "참고: 사이트 제목에 메인 키워드 ‘소셜 매시업’이 포함되어 있지 않습니다." }} />}
        </div>
      )}
    </div>
  );
}
