import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_KEY);

let browserClient: SupabaseClient | null = null;

/** Browser client for /admin (persisted session in localStorage). */
export function getBrowserSupabase(): SupabaseClient {
  if (!isSupabaseConfigured) throw new Error("Supabase 환경변수가 설정되지 않았습니다.");
  if (!browserClient) {
    browserClient = createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, storageKey: "snsnodetable-admin" },
    });
  }
  return browserClient;
}

