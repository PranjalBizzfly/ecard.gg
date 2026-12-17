"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { pathFor } from "@/content/registry";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ChevronUp, LogIn, MessageCircleQuestion, Send, ShieldCheck, Sparkles, Minus } from "lucide-react";
import { ANONYMOUS, AMA_LIMITS, AMA_TOPICS, validateAmaField, type AmaField, type AmaValues } from "@/content/ama";
import { FAB_SLOT_ID } from "@/components/ScrollButtons";
import { useIsClient } from "@/lib/use-client";
import "@/styles/ama-widget.css";

/* Floating "Ask Me" chatbot. Uses the same session check and /api/ama endpoint as the AMA page form,
   so questions go through the existing review, approve and publish workflow. */

type Auth =
  | { state: "loading" }
  | { state: "not_configured" | "error" | "signed_out"; signInUrl?: string }
  | { state: "signed_in"; user: { name: string; email: string } };
type Msg = { id: number; from: "bot" | "me"; text: string; tone?: "error" };

const DRAFT_KEY = "ecard-ama-draft";
const OPEN_KEY = "ecard-ama-open";
const WELCOME = "Hi! Ask me anything about eCard: scanning cards, contacts, follow-ups, pricing or your data. Selected questions are reviewed, answered and published.";

export function AmaWidget() {
  const uid = useId();
  const path = usePathname();
  const reduced = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [auth, setAuth] = useState<Auth>({ state: "loading" });
  const [msgs, setMsgs] = useState<Msg[]>([{ id: 0, from: "bot", text: WELCOME }]);
  const [q, setQ] = useState("");
  const [topic, setTopic] = useState("");
  const [anon, setAnon] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [detailsOpen, setDetailsOpen] = useState(true);
  const [sending, setSending] = useState(false);
  const [honey, setHoney] = useState("");
  const [touched, setTouched] = useState<Partial<Record<AmaField, boolean>>>({});
  const [tried, setTried] = useState(false);
  const log = useRef<HTMLDivElement>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const launcher = useRef<HTMLButtonElement>(null);
  // The icon launcher lives in the right-hand scroll stack (ScrollButtons), directly above ↑ / ↓.
  const slot = useIsClient() ? document.getElementById(FAB_SLOT_ID) : null;

  // Session check once, restore any draft saved before a sign-in redirect.
  useEffect(() => {
    let live = true;
    let draft: { question?: string; topic?: string; anonymous?: boolean } = {};
    let reopen = false;
    try {
      draft = JSON.parse(sessionStorage.getItem(DRAFT_KEY) ?? "{}");
      reopen = sessionStorage.getItem(OPEN_KEY) === "1";
      sessionStorage.removeItem(OPEN_KEY);
    } catch {}
    fetch("/api/ama/session", { cache: "no-store", credentials: "same-origin" })
      .then((r) => r.json())
      .then((s: { state?: string; user?: { name: string; email: string }; signInUrl?: string }) => {
        if (!live) return;
        if (s.state === "signed_in" && s.user) { setAuth({ state: "signed_in", user: s.user }); setName(s.user.name); }
        else setAuth({ state: s.state === "signed_out" || s.state === "not_configured" ? s.state : "error", signInUrl: s.signInUrl });
        if (typeof draft.question === "string") setQ(draft.question.slice(0, AMA_LIMITS.question[1]));
        if (typeof draft.topic === "string" && AMA_TOPICS.some((t) => t.id === draft.topic)) setTopic(draft.topic);
        if (typeof draft.anonymous === "boolean") setAnon(draft.anonymous);
        if (reopen) setOpen(true);
      })
      .catch(() => { if (live) setAuth({ state: "error" }); });
    return () => { live = false; };
  }, []);

  useEffect(() => { log.current?.scrollTo({ top: log.current.scrollHeight, behavior: reduced ? "auto" : "smooth" }); }, [msgs, open, reduced]);

  const close = () => { setOpen(false); launcher.current?.focus(); };
  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => area.current?.focus(), 250);
    const k = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("keydown", k);
    return () => { window.clearTimeout(t); document.removeEventListener("keydown", k); };
  }, [open]);

  if (path === "/ama") return null; // the AMA page already has the full form

  const add = (m: Omit<Msg, "id">) => setMsgs((l) => [...l, { ...m, id: l.length ? l[l.length - 1].id + 1 : 1 }]);
  const signedIn = auth.state === "signed_in";
  const guest = auth.state === "not_configured";
  const signInUrl = auth.state === "signed_out" || auth.state === "error" ? auth.signInUrl : undefined;

  const goSignIn = () => {
    if (!signInUrl) return;
    try { sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ question: q, topic, anonymous: anon })); sessionStorage.setItem(OPEN_KEY, "1"); } catch {}
    window.location.assign(signInUrl);
  };

  const mail = signedIn ? auth.user.email : email.trim();
  const live: AmaValues = { question: q.trim(), topic, anonymous: anon, name: name.trim(), email: mail, consent: true };
  const FIELDS: AmaField[] = signedIn || guest ? ["question", "topic", "name", "email"] : ["question"];
  const errs: Partial<Record<AmaField, string>> = {};
  for (const f of FIELDS) { const e = validateAmaField(f, live); if (e) errs[f] = e; }
  const showErr = (f: AmaField) => (tried || touched[f]) && errs[f];
  const fa = (f: AmaField) => ({
    id: `${uid}-${f}`,
    "aria-invalid": showErr(f) ? true : undefined,
    "aria-describedby": showErr(f) ? `${uid}-${f}-err` : undefined,
    onBlur: () => setTouched((t) => ({ ...t, [f]: true })),
  });
  const fe = (f: AmaField) => showErr(f) ? <p className="amaw-err" id={`${uid}-${f}-err`} role="alert">{errs[f]}</p> : null;

  const send = async () => {
    if (sending) return;
    setTried(true);
    if (auth.state === "signed_out") { if (!errs.question) goSignIn(); else area.current?.focus(); return; }
    if (!signedIn && !guest) return;
    const bad = FIELDS.find((f) => errs[f]);
    if (bad) {
      if (bad !== "question") setDetailsOpen(true);
      window.setTimeout(() => (document.getElementById(`${uid}-${bad}`) as HTMLElement | null)?.focus(), 30);
      return;
    }
    const question = live.question;
    const values = live;

    add({ from: "me", text: question });
    setQ("");
    setTried(false);
    setTouched({});
    setSending(true);
    try {
      const res = await fetch("/api/ama", {
        method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, website: honey, page: window.location.pathname }),
      });
      const d = (await res.json().catch(() => ({}))) as { ok?: boolean; code?: string; publishedAs?: string; signInUrl?: string; errors?: Record<string, string | undefined> };
      if (d.ok) {
        try { sessionStorage.removeItem(DRAFT_KEY); } catch {}
        add({ from: "bot", text: `Thank you, your question is in. Our team reads every one. If it is selected, it will be published on the Ask Me Anything page as ${d.publishedAs ?? (anon ? ANONYMOUS : name.trim())}, and we will email ${mail} when it is answered.` });
      } else if (d.code === "auth_required") {
        setAuth({ state: "signed_out", signInUrl: d.signInUrl ?? signInUrl });
        setQ(question);
        add({ from: "bot", text: "Your sign-in has ended. Please sign in again to send your question.", tone: "error" });
      } else if (d.code === "not_configured" || d.code === "auth_not_configured") {
        add({ from: "bot", text: "Questions are not being taken here just yet, so nothing was sent. Please use the contact page for now.", tone: "error" });
      } else {
        setQ(question);
        add({ from: "bot", text: (d.errors && Object.values(d.errors).find(Boolean)) || "We could not send your question just now. Please try again in a moment.", tone: "error" });
      }
    } catch {
      setQ(question);
      add({ from: "bot", text: "We could not send your question just now. Please try again in a moment.", tone: "error" });
    }
    setSending(false);
  };

  const len = q.length, max = AMA_LIMITS.question[1];
  const dur = reduced ? 0.01 : 0.28;

  return (
    <div className="amaw" data-open={open}>
      <AnimatePresence>
        {open && (
          <motion.section
            id={`${uid}-panel`} role="dialog" aria-label="Ask Me Anything" className="amaw-panel"
            initial={{ opacity: 0, y: reduced ? 0 : 18, scale: reduced ? 1 : 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: reduced ? 0 : 12, scale: reduced ? 1 : 0.97 }}
            transition={{ duration: dur, ease: [0.22, 1, 0.36, 1] }}
          >
            <header className="amaw-head">
              <span className="amaw-head-ico"><Sparkles size={20} aria-hidden /></span>
              <div className="amaw-head-t"><b>Ask Me Anything</b><small>eCard</small></div>
              <button type="button" className="amaw-min" onClick={close} aria-label="Minimise chat"><Minus size={20} aria-hidden /></button>
            </header>

            <div className="amaw-log" ref={log} aria-live="polite">
              {msgs.map((m) => (
                <div key={m.id} className={`amaw-msg is-${m.from}${m.tone === "error" ? " is-error" : ""}`}>{m.text}</div>
              ))}
              {sending && <div className="amaw-msg is-bot amaw-typing" aria-label="Sending"><i /><i /><i /></div>}
            </div>

            <div className="amaw-foot">
              {auth.state === "signed_out" && (
                <div className="amaw-gate">
                  <p>Sign in with your eCard account to ask a question. Your typed question is kept.</p>
                  {signInUrl && <button type="button" className="amaw-btn" onClick={goSignIn}><LogIn size={16} aria-hidden />Sign In To Ask</button>}
                </div>
              )}
              {auth.state === "error" && (
                <div className="amaw-gate">
                  <p>We could not check your eCard sign-in just now. Please try again shortly.</p>
                  <Link href={pathFor("contact")} className="amaw-btn">Use The Contact Page</Link>
                </div>
              )}

              <div className="amaw-hp" aria-hidden="true"><input tabIndex={-1} autoComplete="off" value={honey} onChange={(e) => setHoney(e.target.value)} /></div>

              <div className="amaw-details">
                <button type="button" className="amaw-details-h" aria-expanded={detailsOpen} onClick={() => setDetailsOpen((v) => !v)}>
                  <ShieldCheck size={16} aria-hidden /><span>Your details · Choose a category</span><ChevronUp size={16} className="amaw-chev" aria-hidden />
                </button>
              </div>
              {detailsOpen && (
                <div className="amaw-fields">
                  <label className="amaw-check">
                    <input type="checkbox" checked={anon} onChange={(e) => setAnon(e.target.checked)} />
                    <span><b>Ask anonymously</b><small>Shown as &ldquo;{ANONYMOUS}&rdquo;; your name and email stay private</small></span>
                  </label>
                  <div className="amaw-two">
                    <div>
                      <input {...fa("name")} aria-label="Your name" placeholder="Your name" autoComplete="name" value={name} disabled={!signedIn && !guest} maxLength={AMA_LIMITS.name[1]} onChange={(e) => setName(e.target.value)} />
                      {fe("name")}
                    </div>
                    <div>
                      <input {...fa("email")} aria-label="Email" type="email" placeholder="you@company.com" autoComplete="email" value={signedIn ? auth.user.email : email} disabled={!signedIn && !guest} readOnly={signedIn} maxLength={AMA_LIMITS.email} onChange={(e) => setEmail(e.target.value)} />
                      {fe("email")}
                    </div>
                  </div>
                  <select {...fa("topic")} aria-label="Category" value={topic} onChange={(e) => setTopic(e.target.value)}>
                    <option value="" disabled>Select a category</option>
                    {AMA_TOPICS.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
                  </select>
                  {fe("topic")}
                </div>
              )}

              <form className="amaw-compose" onSubmit={(e) => { e.preventDefault(); void send(); }}>
                <textarea {...fa("question")} ref={area} rows={2} maxLength={max} aria-label="Type your question" placeholder="Type your question…" value={q}
                  onChange={(e) => setQ(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(); } }} />
                <button type="submit" className="amaw-send" aria-label="Send question" disabled={sending || auth.state === "loading" || auth.state === "error"}><Send size={18} aria-hidden /></button>
              </form>
              {fe("question")}
              <p className="amaw-count">{max - len} characters left · Enter to send</p>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {slot && createPortal(
        <AnimatePresence>
          {!open && (
            <motion.button
              ref={launcher} type="button" className="fab-round amaw-launch" aria-label="Ask Me Anything" title="Ask Me Anything" aria-expanded={false} aria-controls={`${uid}-panel`}
              onClick={() => setOpen(true)}
              initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }} transition={{ duration: dur }}
              whileHover={reduced ? undefined : { y: -2 }} /* inline transform overrides .fab-round:hover, so lift here */
            >
              <MessageCircleQuestion aria-hidden />
            </motion.button>
          )}
        </AnimatePresence>,
        slot,
      )}
    </div>
  );
}
