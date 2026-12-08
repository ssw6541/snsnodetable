"use client";
/* eslint-disable @next/next/no-img-element */

import { useId, useState } from "react";
import { getBrowserSupabase } from "@/lib/supabase/client";
import type { TextItem } from "@/types/content";

export const inputCls =
  "mt-1.5 block w-full rounded-xs border border-line bg-white px-3 py-2 text-[14px] text-ink outline-none focus:border-teal-deep focus:ring-2 focus:ring-teal/25 disabled:bg-paper-2";

export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block text-[13px] font-semibold text-ink">
      {label}
      {children}
      {hint && <span className="mt-1 block text-[12px] font-normal text-muted">{hint}</span>}
    </label>
  );
}

export function TextInput({ label, value, onChange, hint, placeholder, maxLength, type = "text" }: {
  label: string; value: string | null | undefined; onChange: (v: string) => void; hint?: string; placeholder?: string; maxLength?: number; type?: string;
}) {
  return (
    <Field label={label} hint={hint}>
      <input type={type} className={inputCls} value={value ?? ""} placeholder={placeholder} maxLength={maxLength} onChange={(e) => onChange(e.target.value)} />
    </Field>
  );
}

export function TextArea({ label, value, onChange, rows = 4, hint, maxLength }: {
  label: string; value: string | null | undefined; onChange: (v: string) => void; rows?: number; hint?: string; maxLength?: number;
}) {
  return (
    <Field label={label} hint={hint}>
      <textarea className={`${inputCls} resize-y`} rows={rows} value={value ?? ""} maxLength={maxLength} onChange={(e) => onChange(e.target.value)} />
    </Field>
  );
}

export function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2.5 text-[13px] font-semibold text-ink">
      <span className="relative inline-flex">
        <input type="checkbox" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <span className="h-5 w-9 rounded-full bg-line transition-colors peer-checked:bg-teal-deep" />
        <span className="absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform peer-checked:translate-x-4" />
      </span>
      {label}
    </label>
  );
}

export function Select({ label, value, options, onChange }: { label: string; value: string; options: { value: string; label: string }[]; onChange: (v: string) => void }) {
  return (
    <Field label={label}>
      <select className={inputCls} value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </Field>
  );
}

/** Comma / newline separated list editor for string[] values. */
export function TagsInput({ label, value, onChange, hint }: { label: string; value: string[]; onChange: (v: string[]) => void; hint?: string }) {
  const [text, setText] = useState(value.join(", "));
  return (
    <Field label={label} hint={hint ?? "쉼표(,)로 구분"}>
      <input
        className={inputCls}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          onChange(e.target.value.split(/[,\n]/).map((s) => s.trim()).filter(Boolean));
        }}
      />
    </Field>
  );
}

const ALLOWED_IMAGE = ["image/png", "image/jpeg", "image/webp", "image/gif", "image/svg+xml", "image/avif"];

export function ImageUpload({ label, value, onChange, folder }: { label: string; value: string | null | undefined; onChange: (url: string | null) => void; folder: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const id = useId();

  async function upload(file: File) {
    setError("");
    if (!ALLOWED_IMAGE.includes(file.type)) return setError("PNG, JPG, WEBP, GIF, SVG, AVIF 이미지만 업로드할 수 있습니다.");
    if (file.size > 5 * 1024 * 1024) return setError("5MB 이하 이미지만 업로드할 수 있습니다.");
    setBusy(true);
    try {
      const sb = getBrowserSupabase();
      const ext = (file.name.split(".").pop() || "img").toLowerCase().replace(/[^a-z0-9]/g, "");
      const path = `${folder}/${crypto.randomUUID()}.${ext}`;
      const { error: upErr } = await sb.storage.from("site-assets").upload(path, file, { contentType: file.type, cacheControl: "31536000", upsert: false });
      if (upErr) throw upErr;
      const { data } = sb.storage.from("site-assets").getPublicUrl(path);
      onChange(data.publicUrl);
    } catch (e) {
      setError(`업로드 실패: ${(e as Error).message}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="text-[13px] font-semibold text-ink">
      {label}
      <div className="mt-1.5 flex flex-wrap items-start gap-3">
        <div className="grid h-24 w-36 place-items-center overflow-hidden rounded-xs border border-dashed border-line bg-paper-2">
          {value ? <img src={value} alt="" className="h-full w-full object-cover" /> : <span className="text-[12px] font-normal text-muted">이미지 없음</span>}
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor={id} className={`btn-outline !px-3 !py-1.5 !text-[13px] cursor-pointer ${busy ? "pointer-events-none opacity-60" : ""}`}>
            {busy ? "업로드 중…" : "이미지 업로드"}
          </label>
          <input id={id} type="file" accept={ALLOWED_IMAGE.join(",")} className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) void upload(f); e.target.value = ""; }} />
          {value && <button type="button" className="text-left text-[12px] font-semibold text-[#c0362c] hover:underline" onClick={() => onChange(null)}>이미지 제거</button>}
        </div>
      </div>
      <input className={`${inputCls} mt-2 font-normal`} placeholder="또는 이미지 URL 직접 입력 (https://…)" value={value ?? ""} onChange={(e) => onChange(e.target.value || null)} />
      {error && <p className="mt-1 text-[12px] font-medium text-[#c0362c]">{error}</p>}
    </div>
  );
}

/** Editor for arrays of { title, description } (benefits, workflow steps, FAQ, capabilities). */
export function ItemsEditor({ label, items, onChange, titleLabel = "제목", descLabel = "설명" }: {
  label: string; items: TextItem[]; onChange: (v: TextItem[]) => void; titleLabel?: string; descLabel?: string;
}) {
  const set = (i: number, patch: Partial<TextItem>) => onChange(items.map((it, j) => (j === i ? { ...it, ...patch } : it)));
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    const next = items.slice();
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  return (
    <fieldset>
      <legend className="text-[13px] font-semibold text-ink">{label}</legend>
      <ol className="mt-2 space-y-3">
        {items.map((it, i) => (
          <li key={i} className="grid gap-2 border border-line bg-white p-3 sm:grid-cols-[32px_1fr_auto]">
            <span className="font-mono text-[12px] text-muted">{String(i + 1).padStart(2, "0")}</span>
            <div className="grid gap-2">
              <input className={inputCls + " !mt-0"} placeholder={titleLabel} value={it.title} onChange={(e) => set(i, { title: e.target.value })} />
              <textarea className={inputCls + " !mt-0 resize-y"} rows={2} placeholder={descLabel} value={it.description} onChange={(e) => set(i, { description: e.target.value })} />
            </div>
            <div className="flex gap-1 sm:flex-col">
              <IconBtn label="위로" onClick={() => move(i, -1)} disabled={i === 0}>↑</IconBtn>
              <IconBtn label="아래로" onClick={() => move(i, 1)} disabled={i === items.length - 1}>↓</IconBtn>
              <IconBtn label="삭제" danger onClick={() => onChange(items.filter((_, j) => j !== i))}>✕</IconBtn>
            </div>
          </li>
        ))}
      </ol>
      <button type="button" className="btn-outline mt-3 !px-3 !py-1.5 !text-[13px]" onClick={() => onChange([...items, { title: "", description: "" }])}>
        + 항목 추가
      </button>
    </fieldset>
  );
}

/** Editor for arrays of { label, href } links. */
export function LinksEditor({ label, items, onChange }: { label: string; items: { label: string; href: string }[]; onChange: (v: { label: string; href: string }[]) => void }) {
  const set = (i: number, patch: Partial<{ label: string; href: string }>) => onChange(items.map((it, j) => (j === i ? { ...it, ...patch } : it)));
  return (
    <fieldset>
      <legend className="text-[13px] font-semibold text-ink">{label}</legend>
      <ul className="mt-2 space-y-2">
        {items.map((it, i) => (
          <li key={i} className="grid gap-2 sm:grid-cols-[160px_1fr_auto]">
            <input className={inputCls + " !mt-0"} placeholder="이름 (예: GitHub)" value={it.label} onChange={(e) => set(i, { label: e.target.value })} />
            <input className={inputCls + " !mt-0"} placeholder="https://…" value={it.href} onChange={(e) => set(i, { href: e.target.value })} />
            <IconBtn label="삭제" danger onClick={() => onChange(items.filter((_, j) => j !== i))}>✕</IconBtn>
          </li>
        ))}
      </ul>
      <button type="button" className="btn-outline mt-3 !px-3 !py-1.5 !text-[13px]" onClick={() => onChange([...items, { label: "", href: "" }])}>+ 링크 추가</button>
    </fieldset>
  );
}

export function IconBtn({ children, label, onClick, disabled, danger }: { children: React.ReactNode; label: string; onClick: () => void; disabled?: boolean; danger?: boolean }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={`grid h-8 w-8 place-items-center rounded-xs border text-[13px] transition-colors disabled:opacity-30 ${
        danger ? "border-[#f0c9c5] text-[#c0362c] hover:bg-[#fdf0ef]" : "border-line text-ink hover:bg-paper-2"
      }`}
    >
      {children}
    </button>
  );
}

export type Notice = { kind: "ok" | "error" | "info"; text: string } | null;

export function NoticeBar({ notice }: { notice: Notice }) {
  if (!notice) return null;
  const cls =
    notice.kind === "ok" ? "border-teal-deep bg-[#e8fbfa] text-teal-ink" : notice.kind === "error" ? "border-[#c0362c] bg-[#fdf0ef] text-[#8a2a22]" : "border-line bg-paper-2 text-ink";
  return <p role={notice.kind === "error" ? "alert" : "status"} className={`border-l-[3px] px-4 py-2.5 text-[13.5px] ${cls}`}>{notice.text}</p>;
}

export const SAVED_MSG = "저장 완료 — 데이터베이스에 저장되었습니다. 공개 사이트 반영은 ‘배포 · 반영’ 메뉴에서 재배포를 요청하세요.";

export function PanelHeader({ title, description, children }: { title: string; description?: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
      <div>
        <h2 className="text-[22px] font-bold tracking-[-0.02em] text-ink">{title}</h2>
        {description && <p className="mt-1 text-[14px] text-muted">{description}</p>}
      </div>
      {children}
    </div>
  );
}
