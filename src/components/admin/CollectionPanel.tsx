"use client";

import { useCallback, useEffect, useState } from "react";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { SERVICE_ICON_KEYS } from "@/components/ui/icons";
import { IconBtn, ImageUpload, NoticeBar, PanelHeader, SAVED_MSG, Select, TagsInput, TextArea, TextInput, Toggle, type Notice } from "./fields";

type Row = Record<string, unknown> & { id: string; sort_order: number; is_published: boolean };

type FieldDef =
  | { key: string; label: string; type: "text" | "textarea" | "url"; required?: boolean; hint?: string; full?: boolean }
  | { key: string; label: string; type: "tags"; hint?: string; full?: boolean }
  | { key: string; label: string; type: "toggle" }
  | { key: string; label: string; type: "image"; folder: string; full?: boolean }
  | { key: string; label: string; type: "select"; options: { value: string; label: string }[] };

export interface CollectionConfig {
  table: "services" | "portfolio_projects" | "social_links";
  title: string;
  description: string;
  titleKey: string;
  subtitleKey?: string;
  fields: FieldDef[];
  blank: Record<string, unknown>;
}

const PLATFORMS = ["Instagram", "Threads", "YouTube", "X", "네이버 블로그", "Facebook", "TikTok", "GitHub", "Email", "Website"];

export const COLLECTIONS: Record<"services" | "portfolio" | "social", CollectionConfig> = {
  services: {
    table: "services",
    title: "Services",
    description: "제작 서비스 추가·수정·삭제, 공개 여부, 표시 순서",
    titleKey: "title",
    subtitleKey: "subtitle",
    blank: { title: "새 서비스", subtitle: "", description: "", icon: "mashup", image_url: null, is_published: false },
    fields: [
      { key: "title", label: "서비스명 *", type: "text", required: true },
      { key: "subtitle", label: "부제 (한글명)", type: "text" },
      { key: "description", label: "설명", type: "textarea", full: true },
      { key: "icon", label: "아이콘", type: "select", options: SERVICE_ICON_KEYS.map((k) => ({ value: k, label: k })) },
      { key: "image_url", label: "대표 이미지 (선택)", type: "image", folder: "services", full: true },
    ],
  },
  portfolio: {
    table: "portfolio_projects",
    title: "Portfolio",
    description: "제작 사례 추가·수정·삭제. 서비스 URL이 비어 있으면 ‘배포 준비 중’으로 표시됩니다.",
    titleKey: "title",
    subtitleKey: "category",
    blank: { title: "새 프로젝트", category: "", summary: "", description: "", tech_stack: [], tags: [], image_url: null, image_alt: "", service_url: null, cta_label: "서비스 방문", is_featured: false, is_published: false },
    fields: [
      { key: "title", label: "프로젝트명 *", type: "text", required: true },
      { key: "category", label: "프로젝트 유형", type: "text" },
      { key: "summary", label: "한 줄 소개", type: "textarea", full: true },
      { key: "description", label: "상세 설명", type: "textarea", full: true },
      { key: "tech_stack", label: "기술 스택", type: "tags" },
      { key: "tags", label: "전문 분야 태그", type: "tags" },
      { key: "service_url", label: "서비스 URL", type: "url", hint: "https://… 실제 배포 주소. 비우면 ‘배포 준비 중’" },
      { key: "cta_label", label: "버튼 문구", type: "text" },
      { key: "image_url", label: "대표 이미지 (실제 서비스 스크린샷)", type: "image", folder: "portfolio", full: true },
      { key: "image_alt", label: "이미지 대체 텍스트", type: "text" },
      { key: "is_featured", label: "대표 프로젝트(크게 표시)", type: "toggle" },
    ],
  },
  social: {
    table: "social_links",
    title: "Social Links",
    description: "푸터와 구조화 데이터(sameAs)에 사용되는 SNS 주소",
    titleKey: "label",
    subtitleKey: "url",
    blank: { platform: "Instagram", label: "Instagram", url: "https://", is_published: false },
    fields: [
      { key: "platform", label: "플랫폼", type: "select", options: PLATFORMS.map((p) => ({ value: p, label: p })) },
      { key: "label", label: "표시 이름 *", type: "text", required: true },
      { key: "url", label: "주소 *", type: "url", required: true, hint: "https:// 또는 mailto:" },
    ],
  },
};

export default function CollectionPanel({ config }: { config: CollectionConfig }) {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [editing, setEditing] = useState<Row | null>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const [busy, setBusy] = useState(false);
  const sb = getBrowserSupabase();

  const load = useCallback(async () => {
    const { data, error } = await sb.from(config.table).select("*").order("sort_order").order("created_at");
    if (error) setNotice({ kind: "error", text: `불러오기 실패: ${error.message}` });
    else setRows(data as Row[]);
  }, [sb, config.table]);

  useEffect(() => { setRows(null); setEditing(null); setNotice(null); void load(); }, [load]);

  function validate(r: Row): string | null {
    for (const f of config.fields) {
      const v = r[f.key];
      if ("required" in f && f.required && !(typeof v === "string" && v.trim())) return `${f.label.replace(" *", "")}을(를) 입력하세요.`;
      if (f.type === "url" && typeof v === "string" && v.trim()) {
        const ok = config.table === "social_links" ? /^(https?:\/\/|mailto:)\S+$/i.test(v.trim()) : /^https?:\/\/\S+$/i.test(v.trim());
        if (!ok) return `${f.label.replace(" *", "")} 형식이 올바르지 않습니다.`;
      }
    }
    return null;
  }

  async function saveRow() {
    if (!editing) return;
    const err = validate(editing);
    if (err) return setNotice({ kind: "error", text: err });
    setBusy(true);
    const payload: Record<string, unknown> = { is_published: editing.is_published, sort_order: editing.sort_order };
    for (const f of config.fields) {
      const v = editing[f.key];
      payload[f.key] = typeof v === "string" ? (v.trim() || (f.type === "url" || f.type === "image" ? null : "")) : v;
    }
    const isNew = editing.id.startsWith("new-");
    const q = isNew ? sb.from(config.table).insert(payload) : sb.from(config.table).update(payload).eq("id", editing.id);
    const { error } = await q;
    setBusy(false);
    if (error) return setNotice({ kind: "error", text: `저장 실패: ${error.message}` });
    setNotice({ kind: "ok", text: SAVED_MSG });
    setEditing(null);
    void load();
  }

  async function remove(r: Row) {
    if (!window.confirm(`‘${String(r[config.titleKey])}’ 항목을 삭제할까요? 되돌릴 수 없습니다.`)) return;
    setBusy(true);
    const { error } = await sb.from(config.table).delete().eq("id", r.id);
    setBusy(false);
    if (error) return setNotice({ kind: "error", text: `삭제 실패: ${error.message}` });
    setNotice({ kind: "ok", text: "삭제 완료 — 공개 사이트 반영은 재배포가 필요합니다." });
    if (editing?.id === r.id) setEditing(null);
    void load();
  }

  async function togglePublished(r: Row) {
    const { error } = await sb.from(config.table).update({ is_published: !r.is_published }).eq("id", r.id);
    if (error) return setNotice({ kind: "error", text: `변경 실패: ${error.message}` });
    setNotice({ kind: "ok", text: `${r.is_published ? "비공개" : "공개"}로 변경되었습니다. 공개 사이트 반영은 재배포가 필요합니다.` });
    void load();
  }

  async function move(i: number, d: -1 | 1) {
    if (!rows) return;
    const j = i + d;
    if (j < 0 || j >= rows.length) return;
    // renumber everything in steps of 10 so the order is always well defined
    const next = rows.slice();
    [next[i], next[j]] = [next[j], next[i]];
    setBusy(true);
    const results = await Promise.all(next.map((r, k) => (r.sort_order === (k + 1) * 10 ? null : sb.from(config.table).update({ sort_order: (k + 1) * 10 }).eq("id", r.id))));
    setBusy(false);
    const failed = results.find((x) => x && x.error);
    if (failed && failed.error) setNotice({ kind: "error", text: `순서 변경 실패: ${failed.error.message}` });
    else setNotice({ kind: "ok", text: "표시 순서를 저장했습니다. 공개 사이트 반영은 재배포가 필요합니다." });
    void load();
  }

  function addNew() {
    const maxOrder = rows?.reduce((m, r) => Math.max(m, r.sort_order), 0) ?? 0;
    setEditing({ id: `new-${Date.now()}`, sort_order: maxOrder + 10, ...config.blank } as Row);
    setNotice(null);
  }

  const set = (k: string, v: unknown) => setEditing((e) => (e ? { ...e, [k]: v } : e));

  return (
    <div>
      <PanelHeader title={config.title} description={config.description}>
        <button type="button" className="btn-primary-dark !py-2 !text-[14px]" onClick={addNew} disabled={busy}>+ 새 항목</button>
      </PanelHeader>
      <div className="mt-5"><NoticeBar notice={notice} /></div>

      {editing && (
        <div className="mt-6 border border-teal-deep bg-[#f5fdfd] p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-[16px] font-bold text-ink">{editing.id.startsWith("new-") ? "새 항목 추가" : "항목 수정"}</h3>
            <Toggle label="공개" checked={editing.is_published} onChange={(v) => set("is_published", v)} />
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {config.fields.map((f) => {
              const v = editing[f.key];
              const full = "full" in f && f.full ? "md:col-span-2" : "";
              switch (f.type) {
                case "text":
                case "url":
                  return <div key={f.key} className={full}><TextInput label={f.label} hint={f.hint} value={(v as string) ?? ""} onChange={(x) => set(f.key, x)} /></div>;
                case "textarea":
                  return <div key={f.key} className={full}><TextArea label={f.label} hint={f.hint} rows={3} value={(v as string) ?? ""} onChange={(x) => set(f.key, x)} /></div>;
                case "tags":
                  return <div key={f.key} className={full}><TagsInput label={f.label} hint={f.hint} value={(v as string[]) ?? []} onChange={(x) => set(f.key, x)} /></div>;
                case "toggle":
                  return <div key={f.key} className="self-end pb-2"><Toggle label={f.label} checked={Boolean(v)} onChange={(x) => set(f.key, x)} /></div>;
                case "image":
                  return <div key={f.key} className={full}><ImageUpload label={f.label} folder={f.folder} value={(v as string) ?? null} onChange={(x) => set(f.key, x)} /></div>;
                case "select":
                  return <div key={f.key}><Select label={f.label} value={(v as string) ?? ""} options={f.options} onChange={(x) => set(f.key, x)} /></div>;
              }
            })}
          </div>
          <div className="mt-5 flex gap-2">
            <button type="button" className="btn-primary-dark !py-2 !text-[14px]" disabled={busy} onClick={saveRow}>{busy ? "저장 중…" : "저장"}</button>
            <button type="button" className="btn-outline !py-2 !text-[14px]" onClick={() => setEditing(null)}>취소</button>
          </div>
        </div>
      )}

      <div className="mt-6 overflow-hidden border border-line bg-white">
        {!rows && <p className="p-5 text-[14px] text-muted">불러오는 중…</p>}
        {rows && rows.length === 0 && <p className="p-5 text-[14px] text-muted">항목이 없습니다. ‘+ 새 항목’을 눌러 추가하세요.</p>}
        <ul className="divide-y divide-line">
          {rows?.map((r, i) => (
            <li key={r.id} className={`flex flex-wrap items-center gap-3 px-4 py-3 ${editing?.id === r.id ? "bg-[#f5fdfd]" : ""}`}>
              <span className="w-8 font-mono text-[12px] text-muted">{String(i + 1).padStart(2, "0")}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-semibold text-ink">
                  {String(r[config.titleKey] ?? "")}
                  {r.is_featured === true && <span className="ml-2 rounded-xs bg-teal/20 px-1.5 py-0.5 text-[11px] text-teal-ink">대표</span>}
                </p>
                {config.subtitleKey && <p className="truncate text-[12.5px] text-muted">{String(r[config.subtitleKey] ?? "") || "—"}</p>}
              </div>
              <button type="button" onClick={() => togglePublished(r)} className={`rounded-xs px-2 py-1 text-[12px] font-semibold ${r.is_published ? "bg-[#e8fbfa] text-teal-ink" : "bg-paper-2 text-muted"}`}>
                {r.is_published ? "공개" : "비공개"}
              </button>
              <div className="flex gap-1">
                <IconBtn label="위로" onClick={() => move(i, -1)} disabled={busy || i === 0}>↑</IconBtn>
                <IconBtn label="아래로" onClick={() => move(i, 1)} disabled={busy || i === rows.length - 1}>↓</IconBtn>
                <IconBtn label="수정" onClick={() => { setEditing({ ...r }); setNotice(null); }}>✎</IconBtn>
                <IconBtn label="삭제" danger onClick={() => remove(r)} disabled={busy}>✕</IconBtn>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
