import { amaSignInUrl, getAmaSession } from "@/lib/ama-auth";

/**
 * GET /api/ama/session: tells the AMA form whether the visitor is signed in to eCard,
 * with their name and email when they are, and where to sign in when they are not.
 * Reads the request's cookies, so it always runs per request and is never cached.
 */
export async function GET(request: Request) {
  const session = await getAmaSession(request);
  return Response.json(
    { ...session, signInUrl: amaSignInUrl(request) },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
