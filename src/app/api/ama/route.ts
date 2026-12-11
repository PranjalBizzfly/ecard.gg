import { ANONYMOUS, topicLabel, validateAma, type AmaValues } from "@/content/ama";
import { amaSignInUrl, getAmaSession } from "@/lib/ama-auth";

/**
 * Receives Ask Me Anything questions and POSTs them as JSON to AMA_WEBHOOK_URL
 * (Zapier, Make, Slack, Google Apps Script, …). Optional AMA_WEBHOOK_TOKEN is sent as
 * "Authorization: Bearer <token>".
 *
 * Order of checks: request shape → honeypot → eCard sign-in (src/lib/ama-auth.ts) →
 * field rules (same as the form) → webhook. Nothing is sent unless the visitor is signed in;
 * the email always comes from their eCard account, never from the form.
 */
export const maxDuration = 30;

const MAX_BODY = 8_000; // bytes; a full form is well under 2 KB

export async function POST(request: Request) {
  const raw = await request.text().catch(() => "");
  if (!raw || raw.length > MAX_BODY) return Response.json({ ok: false, code: "invalid", errors: { form: "Invalid request." } }, { status: 400 });

  let body: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") throw new Error();
    body = parsed as Record<string, unknown>;
  } catch {
    return Response.json({ ok: false, code: "invalid", errors: { form: "Invalid request." } }, { status: 400 });
  }

  // Honeypot: real visitors never see or fill this field.
  if (typeof body.website === "string" && body.website.trim()) return Response.json({ ok: true });

  // Sign-in is compulsory.
  const session = await getAmaSession(request);
  // While AMA_AUTH_ME_URL is unset there is no sign-in to check, so the typed name and email are used (guest).
  // Once it is set, sign-in is compulsory again.
  if (session.state === "error") return Response.json({ ok: false, code: "auth_unavailable" }, { status: 502 });
  if (session.state === "signed_out") {
    return Response.json({ ok: false, code: "auth_required", signInUrl: amaSignInUrl(request) }, { status: 401 });
  }
  const account = session.state === "signed_in" ? session.user : null;

  const str = (k: string) => (typeof body[k] === "string" ? (body[k] as string) : "");
  const values: AmaValues = {
    question: str("question").trim(),
    topic: str("topic"),
    anonymous: body.anonymous === true,
    name: str("name").trim(),
    email: account ? account.email : str("email").trim(), // signed in: from the account, whatever the browser sent
    consent: body.consent === true,
  };
  const errors = validateAma(values);
  if (Object.keys(errors).length) return Response.json({ ok: false, code: "invalid", errors }, { status: 422 });

  const url = process.env.AMA_WEBHOOK_URL?.trim();
  if (!url) {
    console.warn("[ama] AMA_WEBHOOK_URL is not set; question not collected.");
    return Response.json({ ok: false, code: "not_configured" }, { status: 503 });
  }

  // Anonymous mode: the name is kept for the team, but the question is published as "Anonymous".
  const publishedAs = values.anonymous ? ANONYMOUS : values.name;
  const payload = {
    type: "ama_question",
    question: values.question,
    topic: values.topic,
    topicLabel: topicLabel(values.topic),
    anonymous: values.anonymous,
    publishedAs,
    name: values.name, // never published when anonymous
    email: values.email, // for "answered" notices only: never published
    account: account ? { name: account.name || null, email: account.email, verified: true } : { name: null, email: null, verified: false, guest: true },
    consentToPublish: true,
    submittedAt: new Date().toISOString(),
    page: typeof body.page === "string" ? body.page.slice(0, 500) : null,
  };

  try {
    const token = process.env.AMA_WEBHOOK_TOKEN?.trim();
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`webhook responded ${res.status}`);
  } catch (err) {
    console.error("[ama] delivery failed:", err instanceof Error ? err.message : err);
    return Response.json({ ok: false, code: "delivery_failed" }, { status: 502 });
  }
  return Response.json({ ok: true, publishedAs, email: values.email });
}
