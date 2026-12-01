/**
 * Which build the server is running, so an open page can tell that Barback
 * was updated under it. See src/components/update-notice.tsx.
 *
 * No sign-in needed: it says only when the running build was made, and the
 * update check on Settings → Releases already shows the version to anyone
 * signed in.
 */
export const dynamic = "force-dynamic";

export function GET() {
  return Response.json(
    { build: process.env.BARBACK_BUILD_ID ?? null },
    { headers: { "Cache-Control": "no-store" } },
  );
}
