"use client";

import { useCallback, useEffect, useState } from "react";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { NoticeBar, PanelHeader, type Notice } from "./fields";

type State = "loading" | "saved" | "requested" | "deployed" | "failed" | "stalled";

const STALL_MS = 20 * 60_000;
const TABLES = ["site_settings", "site_sections", "services", "portfolio_projects", "social_links"] as const;

const fmt = (iso: string | null) => (iso ? new Date(iso).toLocaleString("ko-KR", { dateStyle: "medium", timeStyle: "medium" }) : "—");

export default function DeployPanel() {
  const [builtAt, setBuiltAt] = useState<string | null>(null);
  const [contentAt, setContentAt] = useState<string | null>(null);
  const [req, setReq] = useState<{ at: string | null; status: string | null; error: string | null }>({ at: null, status: null, error: null });
  const [notice, setNotice] = useState<Notice>(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    const sb = getBrowserSupabase();
    const [build, settings, ...latest] = await Promise.all([
      fetch(`/build-info.json?t=${Date.now()}`, { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
      sb.from("site_settings").select("deploy_requested_at, deploy_request_status, deploy_request_error").eq("id", 1).maybeSingle(),
      ...TABLES.map((t) => sb.from(t).select("updated_at").order("updated_at", { ascending: false }).limit(1)),
    ]);
    setBuiltAt((build as { builtAt?: string } | null)?.builtAt ?? null);
    const s = settings.data;
    setReq({ at: s?.deploy_requested_at ?? null, status: s?.deploy_request_status ?? null, error: s?.deploy_request_error ?? null });
    const times = latest.map((r) => (r.data?.[0] as { updated_at?: string } | undefined)?.updated_at).filter(Boolean) as string[];
    setContentAt(times.sort().at(-1) ?? null);
  }, []);

  useEffect(() => {
    void refresh();
    const id = setInterval(refresh, 15_000);
    return () => clearInterval(id);
  }, [refresh]);

  const t = (iso: string | null) => (iso ? Date.parse(iso) : 0);
  let state: State = "loading";
  if (builtAt !== null || req.at || contentAt) {
    if (req.at && t(req.at) > t(builtAt)) {
      if (req.status === "failed") state = "failed";
      else state = Date.now() - t(req.at) > STALL_MS ? "stalled" : "requested";
    } else if (t(contentAt) > t(builtAt)) state = "saved";
    else state = "deployed";
  }

  const STATES: Record<State, { label: string; desc: string; cls: string }> = {
    loading: { label: "확인 중", desc: "상태를 불러오는 중입니다.", cls: "bg-paper-2 text-muted" },
    saved: { label: "데이터 저장 완료 · 미반영", desc: "데이터베이스에는 저장되었지만 공개 사이트에는 아직 반영되지 않았습니다. 재배포를 요청하세요.", cls: "bg-[#fff6e5] text-[#8a5a00]" },
    requested: { label: "배포 요청 완료 · 빌드 중", desc: "Cloudflare Pages가 사이트를 다시 빌드하고 있습니다. 보통 1~3분 걸립니다. 이 화면은 15초마다 갱신됩니다.", cls: "bg-[#e9f1ff] text-[#1f4fa8]" },
    deployed: { label: "공개 배포 완료", desc: "공개 사이트가 최신 데이터로 빌드되어 있습니다.", cls: "bg-[#e8fbfa] text-teal-ink" },
    failed: { label: "배포 실패", desc: req.error ?? "배포 요청이 실패했습니다.", cls: "bg-[#fdf0ef] text-[#8a2a22]" },
    stalled: { label: "배포 실패 또는 지연", desc: "요청 후 20분이 지나도 새 빌드가 확인되지 않았습니다. Cloudflare 대시보드의 Deployments에서 빌드 로그를 확인하세요.", cls: "bg-[#fdf0ef] text-[#8a2a22]" },
  };
  const st = STATES[state];

  async function deploy() {
    setBusy(true);
    setNotice(null);
    try {
      const { data } = await getBrowserSupabase().auth.getSession();
      const token = data.session?.access_token;
      if (!token) throw new Error("세션이 없습니다. 다시 로그인하세요.");
      const res = await fetch("/api/deploy", { method: "POST", headers: { Authorization: `Bearer ${token}` } });
      const body = (await res.json().catch(() => ({}))) as { ok?: boolean; message?: string };
      setNotice({ kind: body.ok ? "ok" : "error", text: body.message ?? `HTTP ${res.status}` });
    } catch (e) {
      setNotice({ kind: "error", text: (e as Error).message });
    } finally {
      setBusy(false);
      void refresh();
    }
  }

  return (
    <div>
      <PanelHeader title="배포 · 반영" description="관리자에서 저장한 내용은 재배포(정적 빌드)를 거쳐 공개 HTML과 SEO 메타데이터에 반영됩니다.">
        <button type="button" className="btn-primary-dark !py-2 !text-[14px]" disabled={busy || state === "requested"} onClick={deploy}>
          {busy ? "요청 중…" : "공개 사이트에 반영 (재배포)"}
        </button>
      </PanelHeader>
      <div className="mt-5"><NoticeBar notice={notice} /></div>

      <div className={`mt-6 p-5 ${st.cls}`} aria-live="polite">
        <p className="font-mono text-[12px] uppercase tracking-widest opacity-70">현재 상태</p>
        <p className="mt-1 text-[22px] font-bold">{st.label}</p>
        <p className="mt-1 text-[14px]">{st.desc}</p>
      </div>

      <dl className="mt-6 grid gap-px overflow-hidden border border-line bg-line sm:grid-cols-3">
        {[
          ["마지막 데이터 저장", fmt(contentAt)],
          ["마지막 배포 요청", fmt(req.at)],
          ["공개 사이트 빌드 시각", fmt(builtAt)],
        ].map(([k, v]) => (
          <div key={k} className="bg-white p-4">
            <dt className="text-[12px] font-semibold text-muted">{k}</dt>
            <dd className="mt-1 text-[15px] font-semibold text-ink">{v}</dd>
          </div>
        ))}
      </dl>

      <ol className="mt-8 space-y-2 text-[13.5px] leading-relaxed text-muted">
        <li>1. 각 메뉴에서 내용을 수정하고 <b className="text-ink">저장</b> → ‘데이터 저장 완료 · 미반영’</li>
        <li>2. <b className="text-ink">공개 사이트에 반영</b> 클릭 → Deploy Hook 호출 → ‘배포 요청 완료 · 빌드 중’</li>
        <li>3. 새 빌드의 <code>/build-info.json</code> 시각이 요청 시각보다 늦어지면 → ‘공개 배포 완료’</li>
        <li className="text-[12.5px]">※ 항목 삭제는 수정 시각이 남지 않으므로, 삭제 후에는 상태와 관계없이 재배포를 요청하세요.</li>
      </ol>
    </div>
  );
}
