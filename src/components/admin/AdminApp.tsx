"use client";

import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { getBrowserSupabase, isSupabaseConfigured } from "@/lib/supabase/client";
import { LogoMark } from "@/components/ui/Logo";
import { inputCls, NoticeBar } from "./fields";
import SettingsPanel from "./SettingsPanel";
import SectionPanel from "./SectionPanel";
import CollectionPanel, { COLLECTIONS } from "./CollectionPanel";
import DeployPanel from "./DeployPanel";
import InquiriesPanel from "./InquiriesPanel";

type Tab =
  | "deploy" | "site" | "hero" | "about" | "services" | "portfolio" | "social-links"
  | "social" | "benefits" | "workflow" | "faq" | "contact" | "seo" | "inquiries";

const MENU: { group: string; items: { id: Tab; label: string }[] }[] = [
  { group: "운영", items: [{ id: "deploy", label: "배포 · 반영" }, { id: "inquiries", label: "문의 내역" }] },
  { group: "사이트", items: [{ id: "site", label: "Site Settings" }, { id: "seo", label: "SEO" }, { id: "social-links", label: "Social Links" }] },
  { group: "섹션", items: [{ id: "hero", label: "Hero" }, { id: "about", label: "About" }, { id: "services", label: "Services" }, { id: "portfolio", label: "Portfolio" }] },
  { group: "Content", items: [{ id: "social", label: "Social Integration" }, { id: "benefits", label: "Benefits" }, { id: "workflow", label: "Process" }, { id: "faq", label: "FAQ" }, { id: "contact", label: "Contact" }] },
];

type AuthState = { kind: "loading" } | { kind: "signed-out" } | { kind: "forbidden"; email: string } | { kind: "admin"; session: Session };

export default function AdminApp() {
  const [auth, setAuth] = useState<AuthState>({ kind: "loading" });

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    const sb = getBrowserSupabase();
    let cancelled = false;

    async function resolve(session: Session | null) {
      if (!session) return !cancelled && setAuth({ kind: "signed-out" });
      // Admin check against the DB (RLS lets a user read only their own admin row).
      const { data, error } = await sb.from("admin_users").select("user_id").eq("user_id", session.user.id).maybeSingle();
      if (cancelled) return;
      if (error || !data) setAuth({ kind: "forbidden", email: session.user.email ?? "" });
      else setAuth({ kind: "admin", session });
    }

    sb.auth.getSession().then(({ data }) => resolve(data.session));
    const { data: sub } = sb.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" || event === "SIGNED_OUT") void resolve(session);
    });
    return () => { cancelled = true; sub.subscription.unsubscribe(); };
  }, []);

  if (!isSupabaseConfigured) {
    return (
      <Centered>
        <h1 className="text-[22px] font-bold text-ink">관리자 페이지 설정 필요</h1>
        <p className="mt-3 text-[14px] leading-relaxed text-muted">
          <code>NEXT_PUBLIC_SUPABASE_URL</code>, <code>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> 환경변수를 설정한 뒤 다시 빌드하세요. 자세한 내용은 <code>docs/SUPABASE_SETUP.md</code>를 참고하세요.
        </p>
      </Centered>
    );
  }
  if (auth.kind === "loading") return <Centered><p className="text-[14px] text-muted">인증 상태 확인 중…</p></Centered>;
  if (auth.kind === "signed-out") return <Login />;
  if (auth.kind === "forbidden") {
    return (
      <Centered>
        <h1 className="text-[22px] font-bold text-ink">접근 권한이 없습니다</h1>
        <p className="mt-3 text-[14px] text-muted">{auth.email} 계정은 관리자 목록(admin_users)에 등록되어 있지 않습니다.</p>
        <button type="button" className="btn-outline mt-6 !py-2 !text-[14px]" onClick={() => getBrowserSupabase().auth.signOut()}>로그아웃</button>
      </Centered>
    );
  }
  return <Dashboard session={auth.session} />;
}

function Centered({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen place-items-center bg-paper-2 px-5">
      <div className="w-full max-w-[420px] border border-line bg-white p-8">
        <div className="mb-6 flex items-center gap-2"><LogoMark className="h-7 w-7" /><span className="font-bold text-ink">Snsnodetable Admin</span></div>
        {children}
      </div>
    </div>
  );
}

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const { error } = await getBrowserSupabase().auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) setError(error.message === "Invalid login credentials" ? "이메일 또는 비밀번호가 올바르지 않습니다." : error.message);
  }

  return (
    <Centered>
      <h1 className="text-[22px] font-bold text-ink">관리자 로그인</h1>
      <p className="mt-1 text-[13px] text-muted">관리자 전용 페이지입니다. 회원가입은 제공하지 않습니다.</p>
      <form onSubmit={submit} className="mt-6 space-y-4">
        <label className="block text-[13px] font-semibold text-ink">이메일<input type="email" required autoComplete="username" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label className="block text-[13px] font-semibold text-ink">비밀번호<input type="password" required autoComplete="current-password" className={inputCls} value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        {error && <NoticeBar notice={{ kind: "error", text: error }} />}
        <button type="submit" disabled={busy} className="btn-primary-dark w-full">{busy ? "로그인 중…" : "로그인"}</button>
      </form>
    </Centered>
  );
}

function Dashboard({ session }: { session: Session }) {
  const [tab, setTab] = useState<Tab>("deploy");
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const fromHash = window.location.hash.slice(1) as Tab;
    if (MENU.some((g) => g.items.some((i) => i.id === fromHash))) setTab(fromHash);
  }, []);
  const go = (t: Tab) => { setTab(t); setMenuOpen(false); history.replaceState(null, "", `#${t}`); window.scrollTo(0, 0); };

  return (
    <div className="min-h-screen bg-paper-2 lg:grid lg:grid-cols-[250px_1fr]">
      <aside className="border-b border-white/10 bg-ink text-white lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto lg:border-b-0">
        <div className="flex items-center justify-between px-5 py-4">
          <a href="/" className="flex items-center gap-2" target="_blank" rel="noopener"><LogoMark className="h-7 w-7" /><span className="font-bold">Admin</span></a>
          <button type="button" className="text-[13px] text-white/70 lg:hidden" aria-expanded={menuOpen} onClick={() => setMenuOpen((v) => !v)}>{menuOpen ? "닫기" : "메뉴"}</button>
        </div>
        <nav className={`${menuOpen ? "block" : "hidden"} px-3 pb-6 lg:block`} aria-label="관리 메뉴">
          {MENU.map((g) => (
            <div key={g.group} className="mt-4">
              <p className="px-2 font-mono text-[11px] uppercase tracking-widest text-white/40">{g.group}</p>
              <ul className="mt-1.5">
                {g.items.map((i) => (
                  <li key={i.id}>
                    <button type="button" onClick={() => go(i.id)} aria-current={tab === i.id ? "page" : undefined}
                      className={`w-full rounded-xs px-2 py-2 text-left text-[14px] transition-colors ${tab === i.id ? "bg-teal font-semibold text-ink" : "text-white/75 hover:bg-white/5 hover:text-white"}`}>
                      {i.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div className="mt-8 border-t border-white/10 px-2 pt-4 text-[12px] text-white/50">
            <p className="truncate">{session.user.email}</p>
            <button type="button" className="mt-2 font-semibold text-white/80 hover:text-teal" onClick={() => getBrowserSupabase().auth.signOut()}>로그아웃</button>
          </div>
        </nav>
      </aside>
      <main className="mx-auto w-full max-w-[980px] px-5 py-8 sm:px-8 sm:py-10">
        {tab === "deploy" && <DeployPanel />}
        {tab === "inquiries" && <InquiriesPanel />}
        {tab === "site" && <SettingsPanel mode="site" />}
        {tab === "seo" && <SettingsPanel mode="seo" />}
        {tab === "services" && <CollectionPanel key="services" config={COLLECTIONS.services} />}
        {tab === "portfolio" && <CollectionPanel key="portfolio" config={COLLECTIONS.portfolio} />}
        {tab === "social-links" && <CollectionPanel key="social" config={COLLECTIONS.social} />}
        {(["hero", "about", "social", "benefits", "workflow", "faq", "contact"] as const).map((k) => tab === k && <SectionPanel key={k} sectionKey={k} />)}
      </main>
    </div>
  );
}
