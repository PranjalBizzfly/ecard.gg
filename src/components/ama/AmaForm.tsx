"use client";

import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { CheckCircle2, LogIn, Send } from "lucide-react";
import {
  AMA_FIELD_ORDER, AMA_LIMITS, AMA_TOPICS, ANONYMOUS, validateAma, validateAmaField,
  type AmaErrors, type AmaField, type AmaValues,
} from "@/content/ama";

const EMPTY: AmaValues = { question: "", topic: "", anonymous: false, name: "", email: "", consent: false };
type Status = "idle" | "sending" | "sent" | "not_configured" | "failed";

/** Sign-in state from /api/ama/session (see src/lib/ama-auth.ts). */
type Auth =
  | { state: "loading" }
  | { state: "not_configured" | "error" | "signed_out"; signInUrl?: string }
  | { state: "signed_in"; user: { name: string; email: string } };

/** What a signed-out visitor has typed survives the trip to the sign-in page (this tab only). */
const DRAFT_KEY = "ecard-ama-draft";
type Draft = Pick<AmaValues, "question" | "topic" | "anonymous">;
const saveDraft = (d: Draft) => { try { sessionStorage.setItem(DRAFT_KEY, JSON.stringify(d)); } catch {} };
const clearDraft = () => { try { sessionStorage.removeItem(DRAFT_KEY); } catch {} };
function readDraft(): Partial<Draft> {
  try {
    const d = JSON.parse(sessionStorage.getItem(DRAFT_KEY) ?? "{}") as Record<string, unknown>;
    return {
      ...(typeof d.question === "string" && { question: d.question.slice(0, AMA_LIMITS.question[1]) }),
      ...(typeof d.topic === "string" && AMA_TOPICS.some((t) => t.id === d.topic) && { topic: d.topic }),
      ...(typeof d.anonymous === "boolean" && { anonymous: d.anonymous }),
    };
  } catch { return {}; }
}

/**
 * AMA question form. Sending needs an eCard sign-in: name and email are filled from the
 * account (email locked to it), and /api/ama checks the session again. Errors show once a
 * field is touched or on submit. No fake success: if anything is not set up or fails, the
 * visitor is told plainly.
 */
export function AmaForm({ contactHref }: { contactHref: string }) {
  const uid = useId();
  const id = (f: string) => `${uid}-${f}`;
  const [v, setV] = useState<AmaValues>(EMPTY);
  const [auth, setAuth] = useState<Auth>({ state: "loading" });
  const [touched, setTouched] = useState<Partial<Record<AmaField, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);
  const [serverErrors, setServerErrors] = useState<AmaErrors>({});
  const [status, setStatus] = useState<Status>("idle");
  const [publishedAs, setPublishedAs] = useState("");
  const [sentTo, setSentTo] = useState("");
  const [honey, setHoney] = useState("");

  const signedIn = auth.state === "signed_in";
  const signInUrl = auth.state !== "loading" && auth.state !== "signed_in" ? auth.signInUrl : undefined;

  // Check sign-in once, then restore any draft and fill name + email from the account.
  useEffect(() => {
    let live = true;
    fetch("/api/ama/session", { cache: "no-store", credentials: "same-origin" })
      .then((r) => r.json())
      .then((s: { state?: string; user?: { name: string; email: string }; signInUrl?: string }) => {
        if (!live) return;
        const draft = readDraft();
        if (s.state === "signed_in" && s.user) {
          const user = s.user;
          setAuth({ state: "signed_in", user });
          setV((cur) => ({ ...cur, ...draft, name: cur.name || user.name, email: user.email }));
        } else {
          setAuth({ state: s.state === "signed_out" || s.state === "not_configured" ? s.state : "error", signInUrl: s.signInUrl });
          setV((cur) => ({ ...cur, ...draft }));
        }
      })
      .catch(() => { if (live) setAuth({ state: "error" }); });
    return () => { live = false; };
  }, []);

  const set = <K extends keyof AmaValues>(k: K, val: AmaValues[K]) => {
    setV((s) => {
      const next = { ...s, [k]: val };
      if (k === "question" || k === "topic" || k === "anonymous") saveDraft({ question: next.question, topic: next.topic, anonymous: next.anonymous });
      return next;
    });
    setServerErrors((s) => ({ ...s, [k]: undefined, form: undefined }));
    if (status === "failed" || status === "not_configured") setStatus("idle");
  };
  const blur = (f: AmaField) => setTouched((t) => ({ ...t, [f]: true }));
  const errorOf = (f: AmaField) => {
    if (!signedIn && (f === "name" || f === "email")) return undefined; // filled after sign-in
    const err = validateAmaField(f, v);
    const typed = f === "question" ? v.question.trim().length > AMA_LIMITS.question[1] : false;
    return (err && (touched[f] || submitted || typed) ? err : undefined) ?? serverErrors[f];
  };
  const aria = (f: AmaField, err?: string, extra?: string) => ({
    "aria-invalid": !!err,
    "aria-describedby": [err ? `${id(f)}-e` : "", extra ?? ""].filter(Boolean).join(" ") || undefined,
  });
  const errText = (f: AmaField, err?: string) => (err ? <p id={`${id(f)}-e`} className="cf-error">{err}</p> : null);

  const goSignIn = () => {
    if (!signInUrl) return;
    saveDraft({ question: v.question, topic: v.topic, anonymous: v.anonymous });
    window.location.assign(signInUrl);
  };

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (auth.state === "loading") return;
    if (auth.state === "signed_out") { goSignIn(); return; }
    setSubmitted(true);
    if (!signedIn) return; // not_configured / error: the notice above the form explains

    const errs = validateAma(v);
    const first = AMA_FIELD_ORDER.find((f) => errs[f]);
    if (first) { document.getElementById(id(first))?.focus(); return; }

    setStatus("sending");
    try {
      const res = await fetch("/api/ama", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ ...v, website: honey, page: window.location.pathname }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; code?: string; errors?: AmaErrors; publishedAs?: string; email?: string; signInUrl?: string };
      if (data.ok) {
        setPublishedAs(data.publishedAs ?? (v.anonymous ? ANONYMOUS : v.name.trim()));
        setSentTo(data.email ?? v.email.trim());
        clearDraft();
        setStatus("sent");
        return;
      }
      if (data.code === "auth_required") { setStatus("idle"); setAuth({ state: "signed_out", signInUrl: data.signInUrl ?? signInUrl }); return; }
      if (data.code === "auth_not_configured") { setStatus("idle"); setAuth({ state: "not_configured" }); return; }
      if (data.code === "not_configured") { setStatus("not_configured"); return; }
      if (data.code === "auth_unavailable") setServerErrors({ form: "We could not check your eCard sign-in just now." });
      if (data.errors) {
        setServerErrors(data.errors);
        const bad = AMA_FIELD_ORDER.find((f) => data.errors?.[f]);
        if (bad) document.getElementById(id(bad))?.focus();
      }
      setStatus("failed");
    } catch {
      setStatus("failed");
    }
  };

  const reset = () => {
    setV((s) => ({ ...EMPTY, name: s.name, email: s.email }));
    setTouched({}); setSubmitted(false); setServerErrors({}); setStatus("idle"); setPublishedAs(""); setSentTo("");
  };

  if (status === "sent") {
    return (
      <div className="ama-card ama-done" role="status" aria-live="polite">
        <CheckCircle2 className="ama-done-ico" aria-hidden />
        <h3 className="ama-done-h">Thank You, Your Question Is In</h3>
        <p>Our team reads every question. If it is selected, it will appear on this page under <strong>{publishedAs}</strong>.</p>
        {sentTo && <p>We will email <strong>{sentTo}</strong> when it is answered. Your email is never published.</p>}
        <button type="button" className="btn-ghost" onClick={reset}>Ask Another Question</button>
      </div>
    );
  }

  const qLen = v.question.length;
  const qErr = errorOf("question"), tErr = errorOf("topic"), nErr = errorOf("name"), eErr = errorOf("email"), cErr = errorOf("consent");
  const accountLocked = !signedIn; // name + email come from the eCard account
  const blocked = auth.state === "not_configured" || auth.state === "error";

  return (
    <form noValidate onSubmit={onSubmit} className="ama-card ama-form" aria-label="Ask a question" aria-busy={auth.state === "loading"}>
      {/* Honeypot for bots: hidden from people and screen readers. */}
      <div className="ama-hp" aria-hidden="true">
        <label htmlFor={id("website")}>Website</label>
        <input id={id("website")} name="website" tabIndex={-1} autoComplete="off" value={honey} onChange={(e) => setHoney(e.target.value)} />
      </div>

      {/* Sign-in status */}
      <div aria-live="polite">
        {auth.state === "loading" && <p className="ama-auth is-loading">Checking your eCard sign-in…</p>}
        {auth.state === "signed_in" && (
          <p className="ama-auth is-in"><CheckCircle2 aria-hidden /> <span>Signed in as <strong>{auth.user.email}</strong></span></p>
        )}
        {auth.state === "signed_out" && (
          <div className="ama-auth is-out">
            <div>
              <p className="ama-auth-h">Sign in to ask a question</p>
              <p className="ama-auth-d">We use your eCard account to confirm who is asking and to tell you when it is answered. You will come straight back here, with your question kept.</p>
            </div>
            {signInUrl && <a href={signInUrl} onClick={(e) => { e.preventDefault(); goSignIn(); }} className="btn-primary ama-auth-btn"><LogIn className="size-4" aria-hidden />Sign In To Continue</a>}
          </div>
        )}
        {blocked && (
          <p className="ama-note">
            {auth.state === "error" ? "We could not check your eCard sign-in just now, so questions cannot be sent. Please try again in a moment, or" : "Sign-in for questions is not switched on yet, so nothing can be sent from this form. Please"}{" "}
            use the <Link href={contactHref}>contact page</Link>{auth.state === "error" ? "." : " for now."}
          </p>
        )}
      </div>

      <div>
        <div className="ama-labelrow">
          <label htmlFor={id("question")} className="ip-label">Your question <span className="ama-req" aria-hidden>*</span></label>
          <span id={id("count")} className={`ama-count${qLen > AMA_LIMITS.question[1] - 50 ? " is-near" : ""}`}>{qLen} / {AMA_LIMITS.question[1]}</span>
        </div>
        <textarea id={id("question")} name="question" rows={5} maxLength={AMA_LIMITS.question[1]} className="ip-control ama-textarea" required
          placeholder="For example: Can I use my own OpenAI key on the Free plan?"
          value={v.question} onChange={(e) => set("question", e.target.value)} onBlur={() => blur("question")} {...aria("question", qErr, id("count"))} />
        {errText("question", qErr)}
      </div>

      <div>
        <label htmlFor={id("topic")} className="ip-label">Topic <span className="ama-req" aria-hidden>*</span></label>
        <select id={id("topic")} name="topic" className="ip-control ama-select" value={v.topic} required
          onChange={(e) => set("topic", e.target.value)} onBlur={() => blur("topic")} {...aria("topic", tErr)}>
          <option value="" disabled>Choose a topic</option>
          {AMA_TOPICS.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
        </select>
        {errText("topic", tErr)}
      </div>

      <div className={`ama-anon${v.anonymous ? " is-on" : ""}`}>
        <div className="ama-anon-text">
          <span id={id("anon-l")} className="ama-anon-h">Ask anonymously</span>
          <span id={id("anon-d")} className="ama-anon-d">Your name and email are still needed to verify you and tell you about the answer, but stay private. The question is published as &ldquo;{ANONYMOUS}&rdquo;.</span>
        </div>
        <button type="button" role="switch" aria-checked={v.anonymous} aria-labelledby={id("anon-l")} aria-describedby={id("anon-d")}
          className="ama-switch" onClick={() => set("anonymous", !v.anonymous)}>
          <span className="ama-switch-knob" aria-hidden />
        </button>
      </div>

      <div className="ama-two">
        <div>
          <label htmlFor={id("name")} className="ip-label">Your name <span className="ama-req" aria-hidden>*</span></label>
          <input id={id("name")} name="name" autoComplete="name" className="ip-control" required minLength={AMA_LIMITS.name[0]} maxLength={AMA_LIMITS.name[1]}
            disabled={accountLocked} placeholder={accountLocked ? "Filled in after you sign in" : undefined}
            value={v.name} onChange={(e) => set("name", e.target.value)} onBlur={() => blur("name")}
            {...aria("name", nErr, id("name-h"))} />
          <p id={id("name-h")} className="ama-help">{v.anonymous ? `Kept private. Your question is shown as “${ANONYMOUS}”.` : "Shown with your question."}</p>
          {errText("name", nErr)}
        </div>
        <div>
          <label htmlFor={id("email")} className="ip-label">Email <span className="ama-req" aria-hidden>*</span></label>
          <input id={id("email")} name="email" type="email" inputMode="email" autoComplete="email" className="ip-control" required
            disabled={accountLocked} readOnly={signedIn} placeholder={accountLocked ? "From your eCard account" : undefined}
            value={v.email} onChange={(e) => set("email", e.target.value)} onBlur={() => blur("email")} {...aria("email", eErr, id("email-h"))} />
          <p id={id("email-h")} className="ama-help">{signedIn ? "From your eCard account. " : ""}We will tell you when it is answered. Never published or shared.</p>
          {errText("email", eErr)}
        </div>
      </div>

      <div>
        <label className="ama-consent">
          <input id={id("consent")} type="checkbox" required checked={v.consent} onChange={(e) => { set("consent", e.target.checked); blur("consent"); }} {...aria("consent", cErr)} />
          <span>I agree that my question may be published on this page, and I have not included passwords or other people&rsquo;s personal data. <span className="ama-req" aria-hidden>*</span></span>
        </label>
        {errText("consent", cErr)}
      </div>

      {auth.state === "signed_out" ? (
        <button type="submit" className="btn-primary ama-submit"><LogIn className="size-4" aria-hidden />Sign In To Submit</button>
      ) : (
        <button type="submit" className="btn-primary ama-submit" disabled={status === "sending" || auth.state === "loading" || blocked}>
          {status === "sending" ? "Sending…" : <>Submit Question <Send className="size-4" aria-hidden /></>}
        </button>
      )}
      <p className="ama-help ama-req-note"><span className="ama-req" aria-hidden>*</span> Required</p>

      <div aria-live="polite" className="ama-status">
        {status === "not_configured" && (
          <p className="ama-note">
            We are not taking questions through this form just yet, so nothing was sent. Please ask us through the{" "}
            <Link href={contactHref}>contact page</Link> for now.
          </p>
        )}
        {status === "failed" && (
          <p className="ama-note is-error">
            {serverErrors.form ?? "We could not send your question just now."} Please try again in a moment, or use the <Link href={contactHref}>contact page</Link>.
          </p>
        )}
        {submitted && signedIn && status === "idle" && Object.keys(validateAma(v)).length > 0 && (
          <p className="ama-note is-error">Please fix the highlighted fields.</p>
        )}
      </div>
    </form>
  );
}
