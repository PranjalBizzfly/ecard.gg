import { SITE } from "@/content/site";

/**
 * Sign-in check for Ask Me Anything. This site has no login of its own: the eCard app does.
 * We ask the app who is signed in by calling AMA_AUTH_ME_URL with the visitor's own cookies.
 * That only works when the app's session cookie reaches this site too (same host, or a cookie
 * set for the shared parent domain, e.g. Domain=.ecard.gg).
 *
 * Settings (server-only env vars):
 *   AMA_AUTH_ME_URL            App URL that returns the signed-in user as JSON, 401/403 when signed out.
 *                              Accepted shapes: { name, email } or { user: { name, email } }
 *                              (fullName / displayName / firstName + lastName also work for the name).
 *   AMA_SIGN_IN_URL            Sign-in page. Default: SITE.signIn.
 *   AMA_SIGN_IN_RETURN_PARAM   Query parameter the sign-in page reads to send people back. Default: "redirect".
 * Until AMA_AUTH_ME_URL is set, sign-in counts as "not connected" and no question can be sent.
 */

export interface AmaUser { name: string; email: string }
export type AmaSession =
  | { state: "not_configured" }
  | { state: "signed_in"; user: AmaUser }
  | { state: "signed_out" }
  | { state: "error" };

const str = (x: unknown) => (typeof x === "string" ? x.trim() : "");

function readUser(data: unknown): AmaUser | null {
  if (!data || typeof data !== "object") return null;
  const d = data as Record<string, unknown>;
  const u = (d.user && typeof d.user === "object" ? d.user : d) as Record<string, unknown>;
  const email = str(u.email);
  const name = str(u.name) || str(u.fullName) || str(u.displayName) || [str(u.firstName), str(u.lastName)].filter(Boolean).join(" ");
  return email ? { name, email } : null;
}

export async function getAmaSession(request: Request): Promise<AmaSession> {
  const url = process.env.AMA_AUTH_ME_URL?.trim();
  if (!url) return { state: "not_configured" };
  const cookie = request.headers.get("cookie");
  if (!cookie) return { state: "signed_out" }; // no session cookie at all: nothing to ask the app
  try {
    const res = await fetch(url, {
      headers: { cookie, accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(5_000),
    });
    if (res.status === 401 || res.status === 403) return { state: "signed_out" };
    if (!res.ok) throw new Error(`auth endpoint responded ${res.status}`);
    const user = readUser(await res.json().catch(() => null));
    return user ? { state: "signed_in", user } : { state: "signed_out" };
  } catch (err) {
    console.error("[ama] sign-in check failed:", err instanceof Error ? err.message : err);
    return { state: "error" };
  }
}

/** Sign-in link that brings the visitor back to the AMA form afterwards. */
export function amaSignInUrl(request: Request): string {
  const base = process.env.AMA_SIGN_IN_URL?.trim() || SITE.signIn;
  const param = process.env.AMA_SIGN_IN_RETURN_PARAM?.trim() || "redirect";
  const origin = (process.env.NEXT_PUBLIC_SITE_URL?.trim() || new URL(request.url).origin).replace(/\/+$/, "");
  const u = new URL(base);
  u.searchParams.set(param, `${origin}/ama#ask-form`);
  return u.toString();
}
