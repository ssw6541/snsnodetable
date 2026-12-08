import type { Env } from "./env";

/** Minimal PostgREST helper (keeps supabase-js out of the Worker bundle). */
export function rest(env: Env, key: string, bearer = key) {
  const base = `${env.NEXT_PUBLIC_SUPABASE_URL!.replace(/\/+$/, "")}/rest/v1`;
  return async function call<T = unknown>(path: string, init: RequestInit = {}): Promise<{ ok: boolean; status: number; data: T | null; error: string | null }> {
    const res = await fetch(`${base}/${path}`, {
      ...init,
      headers: { apikey: key, Authorization: `Bearer ${bearer}`, "Content-Type": "application/json", ...(init.headers ?? {}) },
    });
    const text = await res.text();
    let data: unknown = null;
    try { data = text ? JSON.parse(text) : null; } catch { data = text; }
    return { ok: res.ok, status: res.status, data: res.ok ? (data as T) : null, error: res.ok ? null : typeof data === "object" && data && "message" in data ? String((data as { message: unknown }).message) : `HTTP ${res.status}` };
  };
}

/** Verifies a Supabase access token and returns the user id, or null. */
export async function getUserId(env: Env, accessToken: string): Promise<string | null> {
  const res = await fetch(`${env.NEXT_PUBLIC_SUPABASE_URL!.replace(/\/+$/, "")}/auth/v1/user`, {
    headers: { apikey: env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) return null;
  const user = (await res.json()) as { id?: string };
  return user.id ?? null;
}
