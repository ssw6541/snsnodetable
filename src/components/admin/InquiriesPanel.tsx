"use client";

import { useCallback, useEffect, useState } from "react";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { NoticeBar, PanelHeader, type Notice } from "./fields";

type Inquiry = { id: string; name: string; email: string; company: string | null; service: string | null; message: string; status: string; error: string | null; created_at: string };

const STATUS: Record<string, string> = { pending: "전송 중", sent: "메일 발송됨", failed: "발송 실패", answered: "답변 완료", archived: "보관" };

export default function InquiriesPanel() {
  const [rows, setRows] = useState<Inquiry[] | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const sb = getBrowserSupabase();

  const load = useCallback(async () => {
    const { data, error } = await sb.from("contact_inquiries").select("*").order("created_at", { ascending: false }).limit(200);
    if (error) setNotice({ kind: "error", text: `불러오기 실패: ${error.message}` });
    else setRows(data as Inquiry[]);
  }, [sb]);
  useEffect(() => { void load(); }, [load]);

  async function setStatus(id: string, status: string) {
    const { error } = await sb.from("contact_inquiries").update({ status }).eq("id", id);
    setNotice(error ? { kind: "error", text: error.message } : { kind: "ok", text: `상태를 ‘${STATUS[status]}’(으)로 변경했습니다.` });
    void load();
  }
  async function remove(id: string) {
    if (!window.confirm("이 문의 기록을 삭제할까요? 되돌릴 수 없습니다.")) return;
    const { error } = await sb.from("contact_inquiries").delete().eq("id", id);
    setNotice(error ? { kind: "error", text: error.message } : { kind: "ok", text: "삭제했습니다." });
    void load();
  }

  return (
    <div>
      <PanelHeader title="문의 내역" description="Contact Me로 접수된 문의 기록 (서버 함수에 Supabase 서비스 키가 설정된 경우 기록됨)">
        <button type="button" className="btn-outline !py-2 !text-[14px]" onClick={load}>새로고침</button>
      </PanelHeader>
      <div className="mt-5"><NoticeBar notice={notice} /></div>
      <div className="mt-6 border border-line bg-white">
        {!rows && <p className="p-5 text-[14px] text-muted">불러오는 중…</p>}
        {rows?.length === 0 && <p className="p-5 text-[14px] text-muted">접수된 문의가 없습니다.</p>}
        <ul className="divide-y divide-line">
          {rows?.map((r) => (
            <li key={r.id} className="px-4 py-3">
              <button type="button" className="flex w-full flex-wrap items-center gap-3 text-left" onClick={() => setOpen(open === r.id ? null : r.id)} aria-expanded={open === r.id}>
                <span className={`rounded-xs px-2 py-0.5 text-[12px] font-semibold ${r.status === "failed" ? "bg-[#fdf0ef] text-[#8a2a22]" : r.status === "sent" ? "bg-[#e8fbfa] text-teal-ink" : "bg-paper-2 text-muted"}`}>{STATUS[r.status] ?? r.status}</span>
                <span className="font-semibold text-ink">{r.name}</span>
                <span className="text-[13px] text-muted">{r.service}</span>
                <span className="ml-auto font-mono text-[12px] text-muted">{new Date(r.created_at).toLocaleString("ko-KR")}</span>
              </button>
              {open === r.id && (
                <div className="mt-3 border-t border-line pt-3 text-[14px]">
                  <p><b>이메일</b> <a className="text-teal-ink underline" href={`mailto:${r.email}`}>{r.email}</a>{r.company && <> · <b>회사</b> {r.company}</>}</p>
                  <p className="mt-2 whitespace-pre-wrap bg-paper-2 p-3 text-ink">{r.message}</p>
                  {r.error && <p className="mt-2 text-[12px] text-[#8a2a22]">오류: {r.error}</p>}
                  <div className="mt-3 flex flex-wrap gap-2">
                    {["answered", "archived"].map((s) => (
                      <button key={s} type="button" className="btn-outline !px-3 !py-1 !text-[12px]" onClick={() => setStatus(r.id, s)}>{STATUS[s]}로 표시</button>
                    ))}
                    <button type="button" className="ml-auto text-[12px] font-semibold text-[#c0362c] hover:underline" onClick={() => remove(r.id)}>삭제</button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
