/**
 * POST /api/deploy — admin-only trigger for the Cloudflare Pages Deploy Hook.
 * The hook URL stays a server secret. Admin rights are verified server-side:
 *   1) the Supabase access token must be valid (Auth API),
 *   2) the user must exist in public.admin_users (checked with the user's own token under RLS).
 * The request time is recorded in site_settings so /admin can tell
 * "deploy requested" apart from "publicly deployed" (compared with /build-info.json).
 */
import { json, sameOrigin, type Env } from "./_lib/env";
import { getUserId, rest } from "./_lib/supabase";

const COOLDOWN_MS = 60_000;

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  if (!sameOrigin(request)) return json({ ok: false, message: "허용되지 않은 요청입니다." }, 403);
  if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) return json({ ok: false, message: "Supabase 환경변수가 설정되지 않았습니다." }, 503);

  const token = (request.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!token) return json({ ok: false, message: "로그인이 필요합니다." }, 401);
  const userId = await getUserId(env, token);
  if (!userId) return json({ ok: false, message: "세션이 만료되었습니다. 다시 로그인하세요." }, 401);

  const asUser = rest(env, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, token);
  const admin = await asUser<{ user_id: string }[]>(`admin_users?select=user_id&user_id=eq.${userId}`);
  if (!admin.data?.length) return json({ ok: false, message: "관리자 권한이 없습니다." }, 403);

  if (!env.CLOUDFLARE_DEPLOY_HOOK_URL) return json({ ok: false, message: "CLOUDFLARE_DEPLOY_HOOK_URL이 설정되지 않았습니다. docs/CLOUDFLARE_DEPLOY.md를 참고하세요." }, 503);

  const cur = await asUser<{ deploy_requested_at: string | null; deploy_request_status: string | null }[]>("site_settings?id=eq.1&select=deploy_requested_at,deploy_request_status");
  const last = cur.data?.[0];
  if (last?.deploy_request_status === "requested" && last.deploy_requested_at && Date.now() - Date.parse(last.deploy_requested_at) < COOLDOWN_MS) {
    return json({ ok: false, message: "방금 배포를 요청했습니다. 1분 후 다시 시도하세요." }, 429);
  }

  const requestedAt = new Date().toISOString();
  let status: "requested" | "failed" = "requested";
  let error: string | null = null;
  try {
    const res = await fetch(env.CLOUDFLARE_DEPLOY_HOOK_URL, { method: "POST" });
    if (!res.ok) { status = "failed"; error = `Deploy Hook HTTP ${res.status}`; }
  } catch (e) {
    status = "failed";
    error = `Deploy Hook 호출 실패: ${(e as Error).message}`.slice(0, 200);
  }

  await asUser("site_settings?id=eq.1", {
    method: "PATCH",
    body: JSON.stringify({ deploy_requested_at: requestedAt, deploy_request_status: status, deploy_request_error: error }),
  });

  return status === "requested"
    ? json({ ok: true, requestedAt, message: "배포를 요청했습니다. 빌드가 끝나면 공개 사이트에 반영됩니다." })
    : json({ ok: false, requestedAt, message: error ?? "배포 요청 실패" }, 502);
};

export const onRequest: PagesFunction<Env> = async () => json({ ok: false, message: "Method Not Allowed" }, 405, { Allow: "POST" });
