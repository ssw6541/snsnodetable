// Emitted at build time as /build-info.json. The admin dashboard polls it to tell
// "deploy requested" apart from "publicly deployed" (builtAt > requestedAt).
export const dynamic = "force-static";

export function GET() {
  return Response.json({
    builtAt: new Date().toISOString(),
    commit: process.env.CF_PAGES_COMMIT_SHA ?? null,
    branch: process.env.CF_PAGES_BRANCH ?? null,
  });
}
