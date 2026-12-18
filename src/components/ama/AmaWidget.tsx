"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, ArrowUpRight, ChevronDown, MessageCircleQuestion, Minus, Send, Sparkles } from "lucide-react";
import { AMA_LIMITS } from "@/content/ama";
import { AMA_KB, AMA_KB_FALLBACK, AMA_SUGGESTIONS } from "@/content/ama-kb";
import { SITE } from "@/content/site";
import { FAB_SLOT_ID } from "@/components/ScrollButtons";
import { useIsClient } from "@/lib/use-client";
import "@/styles/ama-widget.css";

/* Floating "Ask Me" chatbot. Questions are answered straight away from the eCard knowledge base
   (public/docs/ama-knowledge-base.md, searched on the server by /api/ama/answer; greetings and other small talk
   are answered from public/docs/ama-small-talk.md), which returns
   { answer, links: [{ label, href }] }. */

type ChatLink = { label: string; href: string };
type Msg = { id: number; from: "bot" | "me"; text: string; tone?: "error"; links?: ChatLink[] };
type KbReply = { ok?: boolean; matched?: boolean; answer?: string; links?: unknown };

const WELCOME = "Hi! I'm the eCard assistant. I can help with card scanning, contacts, follow-ups, features, pricing, policies and how the site works. Pick a question or type your own.";
const EMPTY = "Please write your question.";
/** Shown when the server cannot be reached or gives no usable reply. */
const HELP_LINKS: ChatLink[] = [{ label: "Contact", href: "/contact" }, { label: "Book a Demo", href: "/book-a-demo" }];

/**
 * Only safe link targets become buttons: a path on this site ("/pricing", never "//host") or an https address.
 * ecard.gg addresses open on this site, whichever address it runs on. Anything else is dropped.
 */
function chipHref(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 500 || /[\s"'<>\\\u0000-\u001f]/.test(value)) return null;
  const raw = value.startsWith(SITE.appUrl + "/") || value === SITE.appUrl ? value.slice(SITE.appUrl.length) || "/" : value;
  if (raw.startsWith("/")) return raw.startsWith("//") ? null : raw;
  try {
    const u = new URL(raw);
    return u.protocol === "https:" && !u.username && !u.password ? u.href : null;
  } catch { return null; }
}
function chipLinks(raw: unknown): ChatLink[] {
  if (!Array.isArray(raw)) return [];
  const out: ChatLink[] = [];
  for (const l of raw as { label?: unknown; href?: unknown }[]) {
    const href = chipHref(l?.href), label = typeof l?.label === "string" ? l.label.trim().slice(0, 60) : "";
    if (href && label && !out.some((o) => o.href === href)) out.push({ label, href });
    if (out.length === 3) break;
  }
  return out;
}

function LinkChips({ links }: { links: ChatLink[] }) {
  return (
    <ul className="amaw-links" aria-label="Related pages">
      {links.map((l) => (
        <li key={l.href}>
          {l.href.startsWith("/") ? (
            <Link className="amaw-link" href={l.href}>{l.label}<ArrowRight size={14} aria-hidden /></Link>
          ) : (
            <a className="amaw-link" href={l.href} target="_blank" rel="noopener noreferrer">
              {l.label}<ArrowUpRight size={14} aria-hidden /><span className="sr-only"> (opens in a new tab)</span>
            </a>
          )}
        </li>
      ))}
    </ul>
  );
}

export function AmaWidget() {
  const uid = useId();
  const path = usePathname();
  const reduced = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([{ id: 0, from: "bot", text: WELCOME }]);
  const [q, setQ] = useState("");
  const [asking, setAsking] = useState(false);
  const [tried, setTried] = useState(false);
  const [showTips, setShowTips] = useState(false);
  const log = useRef<HTMLDivElement>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const launcher = useRef<HTMLButtonElement>(null);
  // The icon launcher lives in the right-hand scroll stack (ScrollButtons), directly above ↑ / ↓.
  const slot = useIsClient() ? document.getElementById(FAB_SLOT_ID) : null;

  useEffect(() => { log.current?.scrollTo({ top: log.current.scrollHeight, behavior: reduced ? "auto" : "smooth" }); }, [msgs, open, reduced, asking]);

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
  const chatting = msgs.some((m) => m.from === "me");
  const showErr = tried && !q.trim();

  /** Answers a question (typed, or from a suggestion chip) from the knowledge base. */
  const ask = async (text = q) => {
    const question = text.trim().slice(0, AMA_LIMITS.question[1]);
    if (asking) return;
    if (!question) { setTried(true); area.current?.focus(); return; }
    add({ from: "me", text: question });
    if (text === q) setQ("");
    setTried(false);
    setShowTips(false);
    setAsking(true);
    try {
      const res = await fetch(AMA_KB.answerPath, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question }) });
      const d = (await res.json().catch(() => ({}))) as KbReply;
      if (d.ok && d.answer) add({ from: "bot", text: d.answer, links: Array.isArray(d.links) ? chipLinks(d.links) : HELP_LINKS }); // small talk may have no links
      else add({ from: "bot", text: AMA_KB_FALLBACK, links: HELP_LINKS });
    } catch {
      add({ from: "bot", text: "I could not search the knowledge base just now. Please try again in a moment.", tone: "error", links: HELP_LINKS });
    }
    setAsking(false);
  };

  const tips = (
    <ul className="amaw-tips" aria-label="Suggested questions">
      {AMA_SUGGESTIONS.map((s) => (
        <li key={s.label}>
          <button type="button" className="amaw-tip" disabled={asking} onClick={() => void ask(s.question)}>{s.label}</button>
        </li>
      ))}
    </ul>
  );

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
                <div key={m.id} className={`amaw-msg is-${m.from}${m.tone === "error" ? " is-error" : ""}`}>
                  <p className="amaw-text">{m.text}</p>
                  {m.id === 0 && !chatting && tips}
                  {m.links?.length ? <LinkChips links={m.links} /> : null}
                </div>
              ))}
              {asking && <div className="amaw-msg is-bot amaw-typing" aria-label="Looking for an answer"><i /><i /><i /></div>}
            </div>

            <div className="amaw-foot">
              {chatting && (
                <div className="amaw-more">
                  <button type="button" className="amaw-more-btn" aria-expanded={showTips} aria-controls={`${uid}-tips`} onClick={() => setShowTips((v) => !v)}>
                    Suggested questions <ChevronDown size={14} aria-hidden />
                  </button>
                  {showTips && <div id={`${uid}-tips`}>{tips}</div>}
                </div>
              )}
              <form className="amaw-compose" onSubmit={(e) => { e.preventDefault(); void ask(); }}>
                <textarea id={`${uid}-question`} ref={area} rows={2} maxLength={max} aria-label="Type your question" placeholder="Type your question…" value={q}
                  aria-invalid={showErr || undefined} aria-describedby={showErr ? `${uid}-question-err` : undefined}
                  onChange={(e) => setQ(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void ask(); } }} />
                <button type="submit" className="amaw-send" aria-label="Ask" disabled={asking}><Send size={18} aria-hidden /></button>
              </form>
              {showErr && <p className="amaw-err" id={`${uid}-question-err`} role="alert">{EMPTY}</p>}
              <p className="amaw-count">{max - len} characters left · Enter to ask</p>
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
