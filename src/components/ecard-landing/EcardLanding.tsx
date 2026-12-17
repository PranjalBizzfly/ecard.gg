"use client";

import Link from "next/link";
import { AnimatePresence, motion, useInView, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from "motion/react";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AI_MODELS, WA_LANGUAGES } from "@/content/site";
import { PromoPopup } from "./PromoPopup";
import { EcardFooter, type FooterLinks } from "./EcardFooter";
import { HeroScanner } from "./HeroScanner";

/* /ecard: one premium page that explains the whole product. Every capability, plan note and price comes from
   the site's verified content (src/content/site.ts, docs/product-feature-inventory.md). Product screens are the
   site's own sample illustrations (HeroMock, rendered on the server and passed in as `mocks`); nothing here is real customer data. */

export type MockKey = "scan" | "crm" | "card" | "email" | "whatsapp" | "telegram" | "meeting" | "event" | "analytics" | "admin";
export type Slots = { mocks: Record<MockKey, ReactNode>; pricing: ReactNode; faq: ReactNode; links: FooterLinks; footerBottom: ReactNode };

const EASE = [0.22, 1, 0.36, 1] as const;

/** Entrance styles, chosen per content: rise (body copy and cards), slide (section headings), scale (data such as
    pricing and the scan stage), fade (dense text such as the FAQ). Transform and opacity only; once per element. */
type RevealFrom = "rise" | "left" | "scale" | "fade";
const FROM: Record<RevealFrom, { opacity: number; x?: number; y?: number; scale?: number }> = {
  rise: { opacity: 0, y: 24 },
  left: { opacity: 0, x: -24 },
  scale: { opacity: 0, scale: 0.97 },
  fade: { opacity: 0 },
};

function Reveal({ children, delay = 0, className, style, from = "rise" }: { children: ReactNode; delay?: number; className?: string; style?: CSSProperties; from?: RevealFrom }) {
  const reduced = useReducedMotion();
  return (
    <motion.div className={className} style={style} initial={reduced ? { opacity: 0 } : FROM[from]} whileInView={{ opacity: 1, x: 0, y: 0, scale: 1 }} viewport={{ once: true, amount: 0.15 }} transition={{ duration: reduced ? 0.01 : 0.65, delay: reduced ? 0 : delay, ease: EASE }}>
      {children}
    </motion.div>
  );
}

const P = {
  scan: "M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M7 12h10",
  spark: "M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z",
  chart: "M3 3v18h18M7 15l4-4 3 3 6-6",
  users: "M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8",
  card: "M3 5h18v14H3zM7 9h5M7 13h3M15 9h2v6h-2z",
  mail: "M4 6h16v12H4zM4 7l8 6 8-6",
  chat: "M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z",
  send: "M22 2L11 13M22 2l-7 20-4-9-9-4z",
  mic: "M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3",
  calendar: "M3 5h18v16H3zM3 10h18M8 3v4M16 3v4",
  shield: "M12 3l7 4v5c0 4.5-3 8-7 9-4-1-7-4.5-7-9V7z",
  webhook: "M18 16.98h-5.99c-1.1 0-1.95.94-2.48 1.9A4 4 0 0 1 2 17c.01-.7.2-1.4.57-2M6 17l3.13-5.78c.53-.97.1-2.18-.5-3.1a4 4 0 1 1 6.89-4.06M12 6l3.13 5.73C15.66 12.7 16.9 13 18 13a4 4 0 0 1 0 8",
  sync: "M21 12a9 9 0 0 1-15.5 6.2L3 16M3 12a9 9 0 0 1 15.5-6.2L21 8M21 3v5h-5M3 21v-5h5",
  brain: "M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 6 1V5a3 3 0 0 0-3-1zM15 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-6 1",
  check: "M20 6L9 17l-5-5",
  arrow: "M5 12h14M12 5l7 7-7 7",
  pin: "M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z",
  tag: "M20 12l-8 8-9-9V3h8zM7 7h.01",
  building: "M3 21h18M5 21V7l7-4 7 4v14M9 9h1M14 9h1M9 13h1M14 13h1M10 21v-4h4v4",
  briefcase: "M3 8h18v12H3zM8 8V5a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v3M3 13h18",
  palette: "M12 22a10 10 0 1 1 10-10c0 2.2-1.8 3-4 3h-2a2 2 0 0 0-1 3.7A2 2 0 0 1 12 22zM7.5 11h.01M10.5 7h.01M15.5 7.5h.01",
  rocket: "M5 15c-1 1-2 4-2 6 2 0 5-1 6-2M14 4c3-1 6 0 7 0 0 1 1 4 0 7l-6 6-5-5zM9 14l-3-1 2-4M15 8.5h.01",
  eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
};
const Icon = ({ d, size = 20 }: { d: string; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);

const scrollToId = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });

/* Click (or Enter) opens the screen larger so small text is always readable. Esc / click closes. */
function Zoom({ alt, children }: { alt: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const k = (e: globalThis.KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", k);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const back = opener.current;
    return () => {
      document.removeEventListener("keydown", k);
      document.body.style.overflow = prev;
      back?.focus();
    };
  }, [open]);
  return (
    <>
      <div ref={opener} role="button" tabIndex={0} className="l3-zoom" aria-label={`Enlarge: ${alt}`} onClick={() => setOpen(true)} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), setOpen(true))}>
        {children}
        <span className="l3-zoom-hint" aria-hidden="true">Click to enlarge</span>
      </div>
      {open &&
        createPortal(
          <div className="l3-lightbox" role="dialog" aria-modal="true" aria-label={alt} onClick={() => setOpen(false)}>
            <button ref={closeRef} type="button" className="l3-lightbox-x" aria-label="Close">×</button>
            <div className="l3-lightbox-dash ek-mockbox" onClick={(e) => e.stopPropagation()}>{children}</div>
          </div>,
          document.body,
        )}
    </>
  );
}

/** A product screen: the site's sample illustration, enlargeable. */
function Shot({ m, alt }: { m: ReactNode; alt: string }) {
  return <div className="ek-mockbox"><Zoom alt={alt}>{m}</Zoom></div>;
}

function Btn({ children, onClick, href, kind = "primary", lg = false }: { children: ReactNode; onClick?: () => void; href?: string; kind?: "primary" | "ghost"; lg?: boolean }) {
  const cls = `l7-btn l7-btn-${kind}${lg ? " l7-btn-lg" : ""} l3-btn`;
  const inner = <>{children}{kind === "primary" && <Icon d={P.arrow} size={16} />}</>;
  if (href) return href.startsWith("/") ? <Link className={cls} href={href}>{inner}</Link> : <a className={cls} href={href}>{inner}</a>;
  return <button type="button" className={cls} onClick={onClick}>{inner}</button>;
}

/** Heading text with gradient accent words. The site's TypingHeadings types every heading in <main>. */
const Words = ({ text, accent }: { text: string; accent?: string }) => <>{text}{accent && <> <span className="l3-accent">{accent}</span></>}</>;

function Head({ kicker, title, accent, lead, center = false }: { kicker: string; title: string; accent?: string; lead?: string; center?: boolean }) {
  return (
    <Reveal from={center ? "rise" : "left"} className={`l3-head${center ? " l3-head-c" : ""}`}>
      <span className="l3-kicker"><i />{kicker}</span>
      <h2 className="l3-h2"><Words text={title} accent={accent} /></h2>
      {lead && <p className="l3-lead">{lead}</p>}
    </Reveal>
  );
}

/* ================================================================ 1. HERO */

function Hero() {
  return (
    <section className="l3-hero" data-section="home" id="top">
      {/* AI visiting-card scanner (replaces the 3D globe here; the globe still appears further down the page) */}
      <HeroScanner />
      <div className="l3-hero-shade" aria-hidden="true" />
      <div className="lpx-container l3-hero-in">
        <div className="l3-hero-copy">
          <Reveal><span className="l3-badge"><span className="l7-dot" /> eCard · AI Visiting-Card CRM</span></Reveal>
          <h1 className="l3-h1"><Words text="Every Card You Collect," accent="Scanned Into A Relationship." /></h1>
          <Reveal delay={0.12}>
            <p className="l3-hero-lead">
              eCard reads visiting cards with the AI model you choose, files them as clean contacts, remembers where you met and who
              introduced you, and sends the follow-up by email, WhatsApp or your own digital business card.
            </p>
          </Reveal>
          <Reveal delay={0.18} className="l3-actions">
            <Btn lg kind="ghost" onClick={() => scrollToId("showcase")}>Explore The Platform</Btn>
          </Reveal>
          <Reveal delay={0.24}>
            <ul className="l3-ticks">
              <li><Icon d={P.check} size={15} /> Free plan: 50 scans a month</li>
              <li><Icon d={P.check} size={15} /> No card required</li>
              <li><Icon d={P.check} size={15} /> 14-day Pro trial</li>
            </ul>
          </Reveal>
        </div>
      </div>

      <button type="button" className="l3-scrollcue" onClick={() => scrollToId("demo")} aria-label="Scroll to the scan demo"><i /></button>
    </section>
  );
}

/* ---- slim ticker under the hero: real capabilities */
function Ticker() {
  const items = [...AI_MODELS, "Confidence scores", "Google Maps address check", "Telegram bot", `WhatsApp in ${WA_LANGUAGES.length} languages`, "Email from your own SMTP", "Digital business card", "Meeting memory", "Link tracking", "Roles & 2FA", "Signed webhooks"];
  return (
    <div className="l3-ticker" aria-label="eCard capabilities">
      <div className="l3-ticker-track">
        {[...items, ...items].map((t, i) => <span key={i} aria-hidden={i >= items.length}>{t}</span>)}
      </div>
    </div>
  );
}

/* ====================================================== 2. INTERACTIVE SCAN DEMO */

const FIELDS: { k: string; v: string; tone?: "ok" | "warn" | "map" }[] = [
  { k: "Name", v: "Sample Contact" },
  { k: "Title", v: "Sales Director" },
  { k: "Company", v: "Example Traders" },
  { k: "Phone", v: "+91 98••• •••••" },
  { k: "Email", v: "hello@example.com", tone: "warn" },
  { k: "Address", v: "Andheri East, Mumbai", tone: "map" },
];

function ScanDemo() {
  const [phase, setPhase] = useState<"idle" | "snap" | "read" | "done">("idle");
  const [rows, setRows] = useState(0);
  const [model, setModel] = useState<string>(AI_MODELS[0]);
  const timers = useRef<number[]>([]);
  const box = useRef<HTMLElement>(null);
  const seen = useInView(box, { once: true, amount: 0.4 });

  const clear = useCallback(() => {
    timers.current.forEach((t) => { clearTimeout(t); clearInterval(t); });
    timers.current = [];
  }, []);
  useEffect(() => clear, [clear]);

  const run = useCallback(() => {
    clear();
    setRows(0);
    setPhase("snap");
    timers.current.push(window.setTimeout(() => setPhase("read"), 900));
    timers.current.push(window.setTimeout(() => {
      setPhase("done");
      let i = 0;
      const iv = window.setInterval(() => {
        i += 1;
        setRows(i);
        if (i >= FIELDS.length) clearInterval(iv);
      }, 220);
      timers.current.push(iv);
    }, 2700));
  }, [clear]);
  const reset = () => { clear(); setPhase("idle"); setRows(0); };
  useEffect(() => {
    if (!seen) return;
    const t = window.setTimeout(run, 500);
    return () => clearTimeout(t);
  }, [seen, run]);

  const stepOf = { idle: 0, snap: 1, read: 2, done: 3 }[phase];
  const LABELS = ["Snap", "Read", "Review", "Save"];
  return (
    <section className="l3-sec l3-discover" data-section="demo" id="demo" ref={box}>
      <span id="about" className="l3-anchor" aria-hidden="true" />
      <div className="lpx-container">
        <Head kicker="Interactive scan demo" title="Pick a model and scan a card." accent="Watch the contact build itself." lead="This is how an eCard scan works: snap the front and back, the AI model you choose reads every field, and nothing is saved until you review it." />
        <div className="l3-disc-grid">
          <Reveal from="scale" className="l3-disc-globe">
            <div className="l3-scene l3-disc-scene ek-scanstage" data-phase={phase} aria-hidden="true">
              <div className="ek-vcard">
                <div className="ek-vcard-top"><span className="ek-vcard-logo">ET</span><span><b>Example Traders</b><small>Sample company</small></span></div>
                <div className="ek-vcard-name"><b>Sample Contact</b><small>Sales Director</small></div>
                <div className="ek-vcard-lines"><span>+91 98••• •••••</span><span>hello@example.com</span><span>Andheri East, Mumbai</span></div>
                <span className="ek-vcard-laser" />
              </div>
              <div className={`l3-pin${phase === "idle" ? "" : " is-on"}`}><i /><span>{phase === "read" ? `${model} reading…` : phase === "done" ? "Ready to review" : "Card in frame"}</span></div>
            </div>
            <ol className="l3-steps-row" aria-label="Scan progress">
              {LABELS.map((l, i) => <li key={l} data-on={i < stepOf || (phase === "done" && i <= stepOf)}><i />{l}</li>)}
            </ol>
          </Reveal>

          <div className="l3-disc-ui">
            <Reveal className="l3-panel">
              <div className="l3-field"><span>Capture</span><b>Phone browser · front &amp; back</b></div>
              <div className="l3-field l3-field-src">
                <span>AI model</span>
                <div role="radiogroup" aria-label="AI model">
                  {AI_MODELS.map((s) => (
                    <button key={s} type="button" role="radio" aria-checked={model === s} onClick={() => setModel(s)}>{s}</button>
                  ))}
                </div>
              </div>
              <div className="l3-panel-actions">
                <Btn onClick={run}>{phase === "idle" ? "Run scan" : "Scan again"}</Btn>
                {phase !== "idle" && <button type="button" className="l3-link" onClick={reset}>Reset</button>}
              </div>
            </Reveal>

            <div className="l3-results" aria-live="polite">
              <div className="l3-results-head">
                <span><Icon d={P.users} size={16} /> New contact</span>
                <small>{phase === "read" || phase === "snap" ? `${model} is reading the card…` : phase === "done" ? "Review the fields, then save" : "Waiting for a scan"}</small>
              </div>
              <ul>
                {FIELDS.map((f, i) => (
                  <li key={f.k} data-on={i < rows}>
                    <span className="l3-av"><Icon d={i === 5 ? P.pin : i === 4 ? P.mail : P.tag} size={16} /></span>
                    <span className="l3-row-main"><b>{f.v}</b><small>{f.k}</small></span>
                    {f.tone === "warn" ? <span className="l3-chip ek-chip-warn">Check</span> : f.tone === "map" ? <span className="l3-chip l3-chip-ok"><Icon d={P.check} size={12} /> Maps checked</span> : <span className="l3-chip l3-chip-ok"><Icon d={P.check} size={12} /> High confidence</span>}
                  </li>
                ))}
              </ul>
              <p className="l3-note">Illustrative. Sample data, not a real person. Real fields come from your own cards when you scan them with {model}.</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ================================================= 3. HOW THE ENGINE WORKS */

type StageView = { mock: MockKey; alt: string } | { rows: [string, string][] } | { bars: string[] };
const STAGES: { key: string; icon: string; name: string; body: string; view: StageView }[] = [
  { key: "capture", icon: P.scan, name: "Capture", body: "Snap the front and back in any phone browser, or send a photo to the eCard Telegram bot. There is no app to install.", view: { rows: [["Phone browser", "Front and back of the card"], ["Telegram bot", "Send a photo, the contact is saved"], ["CSV import", "Bring in contacts you already have"]] } },
  { key: "read", icon: P.brain, name: "AI Read", body: `The model you choose reads every field: ${AI_MODELS.join(", ")}. Bring your own key or use eCard's. Add several keys and eCard rotates and fails over when one is rate-limited.`, view: { mock: "scan", alt: "eCard scan screen (sample illustration)" } },
  { key: "review", icon: P.check, name: "Review", body: "Each field gets a confidence score and the address is checked against Google Maps. Nothing is saved until you check it.", view: { bars: ["Name", "Company", "Phone", "Address"] } },
  { key: "save", icon: P.users, name: "Clean Contact", body: "The contact lands in your workspace, tagged by event, city and intent, with duplicate merge and search in plain English.", view: { mock: "crm", alt: "eCard contacts screen (sample illustration)" } },
];

function StageViewBox({ v, mocks }: { v: StageView; mocks: Slots["mocks"] }) {
  if ("mock" in v) return <div className="ek-stage-shot"><Shot m={mocks[v.mock]} alt={v.alt} /></div>;
  if ("rows" in v)
    return (
      <div className="l3-mini">
        {v.rows.map(([k, t]) => <div key={k}><span className="l3-ok"><Icon d={P.check} size={13} /></span><b>{k}</b><small>{t}</small></div>)}
        <p className="l3-note">Illustrative layout of the ways a card enters eCard.</p>
      </div>
    );
  return (
    <div className="l3-mini">
      {v.bars.map((b, i) => <span key={b} className="l3-bar l3-bar-lg"><em>{b}</em><i style={{ ["--w" as string]: `${[90, 78, 84, 70][i]}%` }} /></span>)}
      <p className="l3-note">Illustrative layout. Bar lengths are decorative; eCard shows a confidence score on each field.</p>
    </div>
  );
}

function Engine({ openFeature, mocks }: { openFeature: (k: string) => void; mocks: Slots["mocks"] }) {
  const [cur, setCur] = useState(0);
  const arts = useRef<(HTMLElement | null)[]>([]);
  useEffect(() => {
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => {
        if (e.isIntersecting) {
          setCur(Number((e.target as HTMLElement).dataset.i));
        }
      }),
      { rootMargin: "-42% 0px -42% 0px" },
    );
    arts.current.forEach((a) => a && io.observe(a));
    return () => io.disconnect();
  }, []);
  return (
    <section className="l3-sec l3-engine" data-section="engine" id="engine">
      <div className="lpx-container">
        <Head kicker="How the engine works" title="From a paper card to" accent="a clean, checked contact." lead="Every scan flows through four stages. Scroll to watch the engine change as the card moves through it." />
        <div className="l3-engine-grid">
          <div className="l3-engine-sticky">
            {/* Current stage: cross-fades as the card moves through the engine, with a step progress bar. */}
            <div className="l3-engine-scene l3-stagecard" aria-hidden="true">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div key={cur} className="l3-stagecard-in" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.35, ease: EASE }}>
                  <span className="l3-stagecard-n">Stage 0{cur + 1} of 0{STAGES.length}</span>
                  <span className="l3-stagecard-ico"><Icon d={STAGES[cur].icon} size={34} /></span>
                  <b>{STAGES[cur].name}</b>
                </motion.div>
              </AnimatePresence>
              <div className="l3-stagecard-bar"><motion.i animate={{ width: `${((cur + 1) / STAGES.length) * 100}%` }} transition={{ duration: 0.6, ease: EASE }} /></div>
            </div>
            <ol className="l3-rail" aria-label="Engine stages">
              {STAGES.map((s, i) => <li key={s.key} data-on={i === cur}><i />{s.name}</li>)}
            </ol>
          </div>
          <div className="l3-engine-steps">
            {STAGES.map((s, i) => (
              <article key={s.key} data-i={i} ref={(el) => { arts.current[i] = el; }} className="l3-stage" data-on={i === cur}>
                <span className="l3-stage-n">0{i + 1}</span>
                <h3><Icon d={s.icon} size={22} /> {s.name}</h3>
                <p>{s.body}</p>
                <StageViewBox v={s.view} mocks={mocks} />
              </article>
            ))}
            <div className="l3-cta-row">
              <Btn onClick={() => openFeature("scan")}>Explore AI Scanning</Btn>
              <Btn kind="ghost" onClick={() => scrollToId("how-it-works")}>See The Full Workflow</Btn>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ============================================ 4. FEATURE SHOWCASE */

type View = { mock: MockKey } | { rows: [string, string][] };
const TABS: { key: string; label: string; icon: string; title: string; body: string; note?: string; href: string; view: View }[] = [
  { key: "scan", label: "AI Scanning", icon: P.scan, title: "AI card scanning", body: `Read cards with ${AI_MODELS.slice(0, -1).join(", ")} or ${AI_MODELS[AI_MODELS.length - 1]}. Bring your own key or use eCard's. Every field gets a confidence score, and nothing is saved until you check it.`, note: "Included on every plan. Free covers 50 scans a month.", href: "/product/ai-card-scanning", view: { mock: "scan" } },
  { key: "contacts", label: "Contacts", icon: P.users, title: "Contact management", body: "Clean, searchable contacts from every card. Tag by event, city and intent, merge duplicates, blacklist, archive and import from CSV.", note: "Google Contacts sync starts on the Starter plan.", href: "/product/contact-management", view: { mock: "crm" } },
  { key: "card", label: "Digital Card", icon: P.card, title: "Your digital business card", body: "Premium templates, a QR code, Save-to-contacts and short links that count every click, with bots filtered out.", note: "Included on every plan.", href: "/product/digital-business-card", view: { mock: "card" } },
  { key: "email", label: "Email Intros", icon: P.mail, title: "Intros that send themselves", body: "Preview the AI draft; it goes out from your own mailbox five seconds later. Edit or cancel any time. Works with Gmail, Outlook, Zoho, SendGrid, Brevo, Mailgun, Amazon SES, Resend or any SMTP host.", note: "Included on every plan.", href: "/product/email-and-whatsapp-outreach", view: { mock: "email" } },
  { key: "whatsapp", label: "WhatsApp", icon: P.chat, title: "WhatsApp follow-ups", body: `eCard writes a personal WhatsApp message in ${WA_LANGUAGES.map((l) => l.split(" ")[0]).join(", ").replace(/, ([^,]*)$/, " or $1")} and opens WhatsApp in one tap.`, note: "Included on every plan.", href: "/product/email-and-whatsapp-outreach", view: { mock: "whatsapp" } },
  { key: "telegram", label: "Telegram Bot", icon: P.send, title: "Telegram scanning bot", body: "Send a photo to the eCard bot and the contact is saved, with Open and Send buttons right in the chat. Link it once with a one-time code from Settings → Telegram.", note: "Included on every plan.", href: "/product/telegram-bot", view: { mock: "telegram" } },
  { key: "meeting", label: "Meeting Memory", icon: P.mic, title: "Meeting memory", body: "Capture where you met, who introduced you and voice notes. eCard turns them into a searchable AI summary.", href: "/product/meeting-memory", view: { mock: "meeting" } },
  { key: "events", label: "Events & Expos", icon: P.calendar, title: "Events & expos", body: "Group every card from a trade show and follow up with the whole room.", href: "/product/events-and-expos", view: { mock: "event" } },
  { key: "tracking", label: "Link Tracking", icon: P.eye, title: "Link tracking & analytics", body: "See who opened your card, PDFs and WhatsApp links.", href: "/product/link-tracking-and-analytics", view: { mock: "analytics" } },
  { key: "team", label: "Team & Security", icon: P.shield, title: "Team & security", body: "Roles for owners, admins, managers, members and scan-only guests, with two-factor sign-in, recovery codes, trusted devices, login alerts and an audit log.", note: "White label and a custom domain are on the Business plan.", href: "/product/team-and-security", view: { mock: "admin" } },
  { key: "google", label: "Google Sync", icon: P.sync, title: "Google Contacts & Calendar", body: "Sync contacts to Google Contacts and book meetings with Google Calendar & Meet.", note: "Google Contacts sync and Calendar & Meet booking start on the Starter plan.", href: "/integrations/google-contacts", view: { rows: [["Google Contacts", "Contact sync"], ["Google Calendar & Meet", "Meeting booking"], ["Available", "Starter plan and above"]] } },
  { key: "webhooks", label: "Webhooks", icon: P.webhook, title: "Webhooks & API", body: "Send a signed event to your own tools for every new contact.", note: "Webhooks are on the Professional plan and above.", href: "/integrations/webhooks", view: { rows: [["Event", "Every new contact"], ["Security", "Signed events"], ["Available", "Professional plan and above"]] } },
];

function TabView({ t, mocks }: { t: (typeof TABS)[number]; mocks: Slots["mocks"] }) {
  const v = t.view;
  if ("mock" in v) return <Shot m={mocks[v.mock]} alt={`eCard ${t.label} screen (sample illustration)`} />;
  return (
    <div className="l3-frame l3-frame-lg">
      <div className="l7-chrome"><i /><i /><i /><span>eCard · {t.label}</span></div>
      <div className="l3-ill">
        <div className="l3-ill-head"><span className="l3-card-ico"><Icon d={t.icon} /></span><b>{t.title}</b></div>
        {v.rows.map(([k, x]) => <div key={k} className="l3-ill-row"><small>{k}</small><b>{x}</b></div>)}
        <p className="l3-note">Illustrative layout built from eCard&apos;s documented features.</p>
      </div>
    </div>
  );
}

function Showcase({ tab, setTab, mocks }: { tab: string; setTab: (k: string) => void; mocks: Slots["mocks"] }) {
  const t = TABS.find((x) => x.key === tab) ?? TABS[0];
  const onKey = (e: KeyboardEvent) => {
    const i = TABS.findIndex((x) => x.key === tab);
    const n = e.key === "ArrowDown" || e.key === "ArrowRight" ? i + 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? i - 1 : null;
    if (n === null) return;
    e.preventDefault();
    const k = TABS[(n + TABS.length) % TABS.length].key;
    setTab(k);
    document.getElementById(`l3-tab-${k}`)?.focus();
  };
  return (
    <section className="l3-sec l3-showcase" data-section="features" id="showcase">
      <span id="features" className="l3-anchor" aria-hidden="true" />
      <div className="lpx-container">
        <Head kicker="Feature showcase" title="Every part of eCard," accent="one click away." lead="Pick a feature and the screen changes with it. All screens are illustrations with sample data, built from eCard's documented features." />
        <div className="l3-show-grid">
          <div className="l3-tabs" role="tablist" aria-label="eCard features" aria-orientation="vertical" onKeyDown={onKey}>
            {TABS.map((x) => (
              <button key={x.key} id={`l3-tab-${x.key}`} type="button" role="tab" aria-selected={x.key === tab} aria-controls="l3-tabpanel" tabIndex={x.key === tab ? 0 : -1} onClick={() => setTab(x.key)}>
                <Icon d={x.icon} size={17} /><span>{x.label}</span>
              </button>
            ))}
          </div>
          <div className="l3-show-stage" id="l3-tabpanel" role="tabpanel" aria-labelledby={`l3-tab-${t.key}`}>
            <div className="l3-show-glow" aria-hidden="true" />
            <AnimatePresence mode="wait">
              <motion.div key={t.key} className="l3-show-card" initial={{ opacity: 0, y: 18, scale: 0.985 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.35, ease: EASE }}>
                <TabView t={t} mocks={mocks} />
                <div className="l3-show-copy">
                  <h3>{t.title}</h3>
                  <p>{t.body}</p>
                  {t.note && <small>{t.note}</small>}
                  <Link className="ek-more" href={t.href}>Read more about {t.title.toLowerCase()} <Icon d={P.arrow} size={14} /></Link>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
        <div className="l3-cta-row l3-cta-c">
          <Btn kind="ghost" href="/product/platform-overview">See The Platform Overview</Btn>
        </div>
      </div>
    </section>
  );
}

/* ============================================ 5. INTEGRATIONS */

const HUB = [
  { name: "Telegram", icon: P.send, tag: "Capture", body: "Send a card photo to the eCard bot. The contact is saved and emailed." },
  { name: "WhatsApp", icon: P.chat, tag: "Follow-up", body: `Personal messages in ${WA_LANGUAGES.map((l) => l.split(" ")[0]).join(", ")}, opened in one tap.` },
  { name: "Email & SMTP", icon: P.mail, tag: "Follow-up", body: "Gmail, Outlook, Zoho, SendGrid, Brevo, Mailgun, Amazon SES, Resend or any SMTP host." },
  { name: "Google", icon: P.sync, tag: "Sync", body: "Google Contacts sync and Calendar & Meet booking (Starter plan and above). Addresses are checked against Google Maps." },
  { name: "AI Models", icon: P.brain, tag: "Scanning", body: "Claude, OpenAI, Gemini, DeepSeek, Grok, Azure or a custom endpoint, with your own key or eCard's." },
  { name: "Webhooks", icon: P.webhook, tag: "Connect", body: "A signed event for every new contact, sent to your own tools (Professional plan and above)." },
];

function Integrations() {
  const reduced = useReducedMotion();
  return (
    <section className="l3-sec l3-integ" data-section="integrations" id="integrations">
      <div className="lpx-container">
        <Head kicker="Integrations" title="One hub for every" accent="capture, sync and follow-up." lead="eCard captures cards from where you are, reads them with the AI you choose and sends the follow-up through the tools you already use." />
      </div>
      {/* Static hub: eCard in the middle, its tools around it. Each tool fades in once, in order. */}
      <div className="l3-hub-scene l3-hub-board" aria-hidden="true">
        {HUB.map((h, i) => (
          <motion.span key={h.name} className="l3-hub-label" data-slot={i}
            initial={{ opacity: 0, x: reduced ? 0 : i % 2 ? 18 : -18 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: reduced ? 0.01 : 0.55, delay: reduced ? 0 : 0.1 + Math.floor(i / 2) * 0.09, ease: EASE }}>
            <Icon d={h.icon} size={15} />
            {h.name}
          </motion.span>
        ))}
        <div className="l3-hub-core">ECARD</div>
      </div>
      <div className="lpx-container">
        <ul className="l3-hub-list">
          {HUB.map((h) => (
            <li key={h.name}>
              <span className="l3-hub-ico"><Icon d={h.icon} size={20} /></span>
              <div><b>{h.name}</b> <em>{h.tag}</em><p>{h.body}</p></div>
            </li>
          ))}
        </ul>
        <div className="l3-cta-row l3-cta-c"><Btn href="/integrations">Explore Integrations</Btn></div>
      </div>
    </section>
  );
}

/* ============================================== 6. STEP-BY-STEP WORKFLOW (pinned) */

/** How each step's screen enters (transform/opacity only); the screen's own parts animate in CSS by data-step. */
const STEP_IN = {
  scan: { initial: { opacity: 0, rotateY: -16, rotateX: 6, scale: 0.96 }, exit: { opacity: 0, rotateY: 10, scale: 0.97 } },
  remember: { initial: { opacity: 0, y: 46, scale: 0.97 }, exit: { opacity: 0, y: -24, scale: 0.98 } },
  follow: { initial: { opacity: 0, x: 90, rotateY: 22 }, exit: { opacity: 0, x: -48, rotateY: -10 } },
  track: { initial: { opacity: 0, y: 44, rotateX: 26, scale: 0.94 }, exit: { opacity: 0, y: -18, rotateX: -8, scale: 0.98 } },
} as const;
const STILL = { initial: { opacity: 0 }, exit: { opacity: 0 } };

/** The step's app screen: enters with its own 3D move and tilts toward the mouse while hovered. */
function HowStage({ step, children }: { step: keyof typeof STEP_IN; children: ReactNode }) {
  const reduced = useReducedMotion();
  const el = useRef<HTMLDivElement>(null);
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (reduced || e.pointerType !== "mouse" || !el.current) return;
    const r = el.current.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    const k = step === "track" ? 1.5 : 1; // the analytics dashboard floats a little more freely
    el.current.style.setProperty("--ry", `${(x * 7 * k).toFixed(2)}deg`);
    el.current.style.setProperty("--rx", `${(-y * 6 * k).toFixed(2)}deg`);
  };
  const leave = () => { el.current?.style.setProperty("--rx", "0deg"); el.current?.style.setProperty("--ry", "0deg"); };
  /* Follow Up: "Sending in 5s" sends now, "Cancel" cancels; a second click puts the draft back. Stops the
     click here so it does not also open the enlarge view. */
  const sendbar = (e: MouseEvent<HTMLDivElement>) => {
    const t = e.target as HTMLElement;
    const screen = t.closest<HTMLElement>(".l3-how-screen[data-step=follow]");
    const act = t.closest(".hx-sendbar em") ? "cancel" : t.closest(".hx-sendbar") ? "sent" : null;
    if (!screen || !act) return;
    e.stopPropagation();
    screen.dataset.send = screen.dataset.send ? "" : act;
  };
  const v = reduced ? STILL : STEP_IN[step];
  return (
    <div className="l3-how-stage" data-step={step} ref={el} onPointerMove={move} onPointerLeave={leave} onClickCapture={sendbar}>
      <div className="l3-how-tilt">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={step} className="l3-how-screen" data-step={step} initial={v.initial} animate={{ opacity: 1, x: 0, y: 0, rotateX: 0, rotateY: 0, scale: 1 }} exit={v.exit}
            transition={{ duration: reduced ? 0.15 : 0.6, ease: EASE }}>
            {children}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

const FLOW: { n: string; icon: string; body: string; mock: MockKey; step: keyof typeof STEP_IN }[] = [
  { n: "Scan", icon: P.scan, body: "Snap a card in any phone browser or Telegram. The AI reads it and you review each field before saving.", mock: "scan", step: "scan" },
  { n: "Remember", icon: P.mic, body: "Note where you met and who introduced you, add voice notes and get a searchable AI summary.", mock: "meeting", step: "remember" },
  { n: "Follow Up", icon: P.send, body: "Send an intro from your own mailbox or a WhatsApp message in English, Hindi or Marathi, with your digital card.", mock: "email", step: "follow" },
  { n: "Track", icon: P.chart, body: "See who opened your card, PDFs and WhatsApp links, so you know who to call next.", mock: "analytics", step: "track" },
];

function HowItWorks({ mocks }: { mocks: Slots["mocks"] }) {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const [s, setS] = useState(0);
  useMotionValueEvent(p, "change", (v) => setS(v < 0.26 ? 0 : v < 0.51 ? 1 : v < 0.76 ? 2 : 3));
  const bar = useTransform(p, [0, 1], ["0%", "100%"]);
  const hue = useTransform(p, [0, 0.33, 0.66, 1], ["rgb(128 24 247 / .18)", "rgb(240 171 252 / .14)", "rgb(50 2 184 / .2)", "rgb(49 196 113 / .14)"]);
  const f = FLOW[s];
  return (
    <section className="l3-how" data-section="workflow" id="how-it-works" ref={ref}>
      <div className="l3-how-pin">
        <motion.div className="l3-how-bg" style={{ background: hue }} aria-hidden="true" />
        <div className="lpx-container l3-how-in">
          <div className="l3-how-copy">
            <span className="l3-kicker"><i />How eCard works</span>
            <h2 className="l3-h2"><Words text="One card." accent="Four steps." /></h2>
            <ol className="l3-how-list">
              {FLOW.map((x, i) => (
                <li key={x.n} data-on={i === s} data-done={i < s}><span><Icon d={x.icon} size={16} /></span><b>{x.n}</b></li>
              ))}
            </ol>
            <AnimatePresence mode="wait">
              <motion.p key={s} className="l3-how-body" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.3 }}>{f.body}</motion.p>
            </AnimatePresence>
          </div>
          <div className="l3-how-visual">
            <div className="l3-how-shot ek-how-shot">
              <HowStage step={f.step}>
                <Shot m={mocks[f.mock]} alt={`eCard ${f.n} step (sample illustration)`} />
              </HowStage>
            </div>
            <div className="l3-prog"><motion.i style={{ width: bar }} /></div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ====================================================== 7. BEFORE vs AFTER */

const BEFORE = ["Typing every card in by hand", "Stacks of cards in a drawer or a spreadsheet", "Forgetting where you met and what was said", "Follow-ups that never get sent"];
const AFTER = ["AI reads each card; you review before saving", "Every contact searchable in one workspace", "Meeting memory with voice notes and an AI summary", "Email and WhatsApp intros that send themselves"];

function Compare() {
  const [pos, setPos] = useState(92);
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef(false);
  const seen = useInView(box, { once: true, amount: 0.5 });
  const reduced = useReducedMotion();
  useEffect(() => {
    if (!seen) return;
    if (reduced) {
      const r = requestAnimationFrame(() => setPos(50));
      return () => cancelAnimationFrame(r);
    }
    let raf = 0;
    const t0 = performance.now() + 250;
    const step = (n: number) => {
      const k = Math.min(1, Math.max(0, (n - t0) / 1400));
      setPos(92 - 42 * (1 - Math.pow(1 - k, 3)));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [seen, reduced]);
  const set = (clientX: number) => {
    const r = box.current!.getBoundingClientRect();
    setPos(Math.min(96, Math.max(4, ((clientX - r.left) / r.width) * 100)));
  };
  return (
    <section className="l3-sec l3-compare" data-section="compare" id="compare">
      <div className="lpx-container">
        <Head center kicker="Before vs after" title="Paper cards" accent="vs. eCard." lead="Drag the handle to move from a stack of paper to one organised workspace." />
        <Reveal>
          <div className="l3-split" ref={box} onPointerDown={(e) => { drag.current = true; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); set(e.clientX); }} onPointerMove={(e) => drag.current && set(e.clientX)} onPointerUp={() => (drag.current = false)} onPointerCancel={() => (drag.current = false)}>
            <div className="l3-side l3-after">
              <span className="l3-side-tag"><span className="l7-mark l7-mark-sm">e</span> With eCard</span>
              <ul>{AFTER.map((a) => <li key={a}><span className="l3-ok"><Icon d={P.check} size={13} /></span>{a}</li>)}</ul>
              <div className="l3-tidy" aria-hidden="true">{[0, 1, 2].map((i) => <span key={i} style={{ ["--i" as string]: i }}><Icon d={P.card} size={14} /><b /><em /></span>)}</div>
            </div>
            <div className="l3-side l3-before" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
              <span className="l3-side-tag">Without eCard</span>
              <ul>{BEFORE.map((b) => <li key={b}><span className="l3-x">×</span>{b}</li>)}</ul>
              <div className="l3-mess" aria-hidden="true">{["Card stack", "contacts_final_v2.xlsx", "Notes on the back", "Who was this?"].map((n, i) => <span key={n} style={{ ["--i" as string]: i }}>{n}</span>)}</div>
            </div>
            <div className="l3-handle" role="slider" tabIndex={0} aria-label="Compare without and with eCard" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pos)} style={{ left: `${pos}%` }} onKeyDown={(e) => { if (e.key === "ArrowLeft") setPos((v) => Math.max(4, v - 6)); if (e.key === "ArrowRight") setPos((v) => Math.min(96, v + 6)); }}>
              <span><Icon d="M9 6l-6 6 6 6M15 6l6 6-6 6" size={16} /></span>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* =================================================== 8. WHO IT IS FOR */

const AUDIENCE = [
  { icon: P.building, name: "Real estate", body: "Turn site-visit cards into booked visits. Send the brochure with your card, see who opened it, follow up in Marathi or Hindi.", href: "/solutions/real-estate" },
  { icon: P.calendar, name: "Events & expos", body: "Scan the stack from every booth and follow up with the whole room the same evening.", href: "/solutions/events-and-expos" },
  { icon: P.briefcase, name: "Sales teams", body: "Shared workspace, roles and one place for every card the team collects.", href: "/solutions/sales-teams" },
  { icon: P.palette, name: "Agencies", body: "White-label cards on your own domain for the brands you represent (Business plan).", href: "/solutions/agencies" },
  { icon: P.rocket, name: "Startup founders", body: "Start on the Free plan with 5 users and 50 scans a month, then follow up with every investor and customer you meet.", href: "/solutions/startup-founders" },
];

/** Card with subtle depth: tilts up to 4deg toward the pointer, lifts on hover (CSS) and a soft light follows the pointer. */
function GlowCard({ children, className }: { children: ReactNode; className?: string }) {
  const el = useRef<HTMLDivElement>(null);
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || !el.current) return;
    const r = el.current.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    el.current.style.setProperty("--gx", `${x * 100}%`);
    el.current.style.setProperty("--gy", `${y * 100}%`);
    el.current.style.setProperty("--ry", `${(x - 0.5) * 8}deg`);
    el.current.style.setProperty("--rx", `${(0.5 - y) * 8}deg`);
  };
  const leave = () => { el.current?.style.setProperty("--rx", "0deg"); el.current?.style.setProperty("--ry", "0deg"); };
  return <div ref={el} className={className} onPointerMove={move} onPointerLeave={leave}>{children}</div>;
}

function Audience() {
  return (
    <section className="l3-sec l3-aud" data-section="audience" id="audience">
      <div className="lpx-container">
        <Head kicker="Who it is for" title="Made for people who" accent="collect cards for a living." />
        <div className="l3-aud-grid">
          {AUDIENCE.map((a, i) => (
            <Reveal key={a.name} delay={i * 0.06} className="l3-aud-cell">
              <GlowCard className="l3-aud-card">
                <span className="l3-aud-no">0{i + 1}</span>
                <span className="l3-aud-ico"><Icon d={a.icon} size={26} /></span>
                <h3>{a.name}</h3>
                <p>{a.body}</p>
                <Link className="ek-more" href={a.href}>See the use case <Icon d={P.arrow} size={14} /></Link>
                <span className="l3-aud-glow" aria-hidden="true" />
              </GlowCard>
            </Reveal>
          ))}
        </div>
        <div className="l3-cta-row l3-cta-c"><Btn href="/solutions/use-cases">Find Your Use Case</Btn></div>
      </div>
    </section>
  );
}

/* ========================================================== 12. FINAL CTA */

const FINAL_CHIPS = [
  { cls: "l3-cf-a", icon: P.scan, label: "Card scanned" },
  { cls: "l3-cf-b", icon: P.users, label: "Contact saved" },
  { cls: "l3-cf-c", icon: P.send, label: "Follow-up sent" },
];

function FinalCta() {
  const reduced = useReducedMotion();
  return (
    <section className="l3-final" data-section="final" id="get-started">
      <div className="l3-final-shade" aria-hidden="true" />
      {/* The three steps of a card's journey fade up once, in order. */}
      {FINAL_CHIPS.map((c, i) => (
        <motion.div key={c.cls} className={`l3-chip-float ${c.cls}`} aria-hidden="true"
          initial={{ opacity: 0, y: reduced ? 0 : 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: reduced ? 0.01 : 0.55, delay: reduced ? 0 : 0.2 + i * 0.15, ease: EASE }}>
          <Icon d={c.icon} size={14} /> {c.label}
        </motion.div>
      ))}
      <div className="lpx-container l3-final-in">
        <Reveal>
          <span className="l3-kicker"><i />Get started</span>
          <h2 className="l3-h2 l3-final-h"><Words text="Turn Your Next Stack Of Cards" accent="Into Relationships." /></h2>
          <p className="l3-lead">Create a free workspace, scan your first cards and send the follow-up today.</p>
          <div className="l3-actions l3-actions-c">
            <Btn lg kind="ghost" href="/contact-sales">Talk To Sales</Btn>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ----------------------------------------------------- sticky CTA */

function StickyCta() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const f = () => {
      const y = window.scrollY;
      const nearEnd = window.innerHeight + y > document.documentElement.scrollHeight - 1100;
      setShow(y > 700 && !nearEnd);
    };
    f();
    window.addEventListener("scroll", f, { passive: true });
    return () => window.removeEventListener("scroll", f);
  }, []);
  return (
    <div className="l7-sticky" data-show={show} data-sticky-bottom aria-hidden={!show}>
      <span className="l7-sticky-text"><span className="l7-dot" /> Start free: 50 scans a month, no card required</span>
      <div className="l7-sticky-actions">
        <button type="button" className="l7-btn l7-btn-ghost" tabIndex={show ? 0 : -1} onClick={() => scrollToId("pricing")}>Pricing</button>
      </div>
    </div>
  );
}

export function EcardLanding({ mocks, pricing, faq, links, footerBottom }: Slots) {
  const [tab, setTab] = useState("scan");
  const openFeature = (k: string) => {
    setTab(k);
    scrollToId("showcase");
  };
  // Each visit opens at the top (no restored scroll from a previous page).
  useEffect(() => {
    if (!location.hash) window.scrollTo(0, 0);
  }, []);
  // /ecard has its own footer, so hide the site-wide one while this page is shown. Done in an effect (not with
  // body:has(.ek-landing)) because Next keeps the previous page in the DOM, hidden, after navigating away;
  // the effect cleanup runs when that happens, so the main footer comes back on the next page.
  useEffect(() => {
    document.documentElement.classList.add("ek-no-site-footer");
    return () => document.documentElement.classList.remove("ek-no-site-footer");
  }, []);
  return (
    <div className="ek ek-landing l7 l3" data-no-typing="">
      <Hero />
      <Ticker />
      <ScanDemo />
      <Engine openFeature={openFeature} mocks={mocks} />
      <Showcase tab={tab} setTab={setTab} mocks={mocks} />
      <Integrations />
      <HowItWorks mocks={mocks} />
      <Compare />
      <Audience />
      <section className="l3-pricing l3-sec" data-section="pricing" id="pricing">
        <div className="lpx-container">
          <Head center kicker="Pricing" title="Start free." accent="Upgrade as your network grows." lead="Prices in INR per month. Every plan includes AI scanning, the digital card, email and WhatsApp outreach, and the Telegram bot." />
          <Reveal from="scale">{pricing}</Reveal>
          <div className="l3-cta-row l3-cta-c"><Btn href="/pricing">Compare All Plans</Btn><Btn kind="ghost" href={links.fairPrice}>Fair Price Guarantee</Btn></div>
        </div>
      </section>
      <section className="l3-faq l3-sec" data-section="faq" id="faq">
        <div className="lpx-container ek-faq"><Reveal from="fade">{faq}</Reveal></div>
      </section>
      <FinalCta />
      <StickyCta />
      <PromoPopup onExplore={() => scrollToId("showcase")} visual={mocks.scan} />
      <EcardFooter links={links} bottom={footerBottom} />
    </div>
  );
}
