"use client";

import Link from "next/link";
import { animate, motion, useInView, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from "motion/react";
import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import {
  ArrowRight, BookOpen, Building2, Check, Contact, Gem, LayoutGrid, Lock, Mail, MessageCircle, Plug, ScanLine, ShieldCheck, Sparkles, Tag, Users,
  type LucideIcon,
} from "lucide-react";
import { AI_MODELS, PLANS, PRICING_NOTES, ROLES, SITE } from "@/content/site";
import type { TrustBadge, TrustData, TrustMetric } from "@/content/trust";
import { useTrustData } from "@/lib/use-trust";
import { LandingIntro } from "./LandingIntro";

/*
 * /ecard landing page. Every fact is eCard's verified content (src/content/site.ts and the pages it links to);
 * product screens are the site's own sample illustrations (HeroMock, rendered on the server and passed in).
 * Motion: transform, opacity and clip-path only. Pointer tilt and magnetism need a fine pointer; touch keeps
 * the scroll and tap animations. prefers-reduced-motion turns the moving parts off.
 */

export type LandingMocks = Record<"scan" | "crm" | "card" | "outreach" | "analytics", ReactNode>;
export interface LandingProps {
  mocks: LandingMocks;
  /** The landing footer (LandingFooter, a server component), drawn last inside .lp so it shares the page gutters. */
  footer?: ReactNode;
  integrations: { name: string; href: string; kind: string }[];
  /** Metrics and recognition: live data where there is any, else the demo lists (src/content/trust.ts). */
  trust: TrustData;
}

const EASE = [0.22, 1, 0.36, 1] as const;
const VIEW = { once: true, amount: 0.15 } as const;

function useFinePointer() {
  const [fine, setFine] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(hover: hover) and (pointer: fine)");
    const on = () => setFine(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return fine;
}
/** Pointer effects only with a mouse and without reduced motion. */
function usePointerFx() {
  const fine = useFinePointer();
  const reduced = useReducedMotion();
  return fine && !reduced;
}

const scrollToId = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });

/* ---------------------------------------------------------------- shared bits */

/** A button that leans toward the cursor, with a light sweep and a sliding arrow. */
function Magnetic({ href, children, kind = "primary", onClick }: { href?: string; children: ReactNode; kind?: "primary" | "ghost" | "light"; onClick?: () => void }) {
  const on = usePointerFx();
  const x = useSpring(0, { stiffness: 260, damping: 18 }), y = useSpring(0, { stiffness: 260, damping: 18 });
  const move = (e: PointerEvent<HTMLElement>) => {
    if (!on) return;
    const r = e.currentTarget.getBoundingClientRect();
    x.set((e.clientX - r.left - r.width / 2) * 0.25);
    y.set((e.clientY - r.top - r.height / 2) * 0.35);
  };
  const reset = () => { x.set(0); y.set(0); };
  const cls = `lp-btn lp-btn-${kind}`;
  const inner = <>{children}{kind !== "ghost" && <ArrowRight className="lp-btn-arrow" aria-hidden />}</>;
  const props = { className: cls, style: { x, y }, onPointerMove: move, onPointerLeave: reset, whileTap: { scale: 0.96 } };
  if (!href) return <motion.button type="button" {...props} onClick={onClick}>{inner}</motion.button>;
  if (href.startsWith("/")) return <motion.span style={{ x, y, display: "inline-flex" }} onPointerMove={move} onPointerLeave={reset}><Link href={href} className={cls}>{inner}</Link></motion.span>;
  return <motion.a href={href} {...props}>{inner}</motion.a>;
}

const WORD = { hidden: { y: "110%" }, show: (i: number) => ({ y: "0%", transition: { delay: 0.05 * i, duration: 0.7, ease: EASE } }) };

/** Section heading: kicker, then the title rises word by word. */
function Head({ kicker, title, accent, lead, center = false, dark = false }: { kicker: string; title: string; accent?: string; lead?: string; center?: boolean; dark?: boolean }) {
  const reduced = useReducedMotion();
  const words = title.split(" ");
  return (
    <div className={`lp-head${center ? " is-c" : ""}${dark ? " is-dark" : ""}`}>
      <motion.span className="lp-kicker" initial={reduced ? false : { opacity: 0, x: -14 }} whileInView={{ opacity: 1, x: 0 }} viewport={VIEW} transition={{ duration: 0.5, ease: EASE }}>{kicker}</motion.span>
      {/* The heading itself is watched: its words start hidden below their masks, which never count as in view. */}
      <motion.h2 className="lp-h2" initial={reduced ? false : "hidden"} whileInView="show" viewport={VIEW}>
        {[...words, ...(accent ? [accent] : [])].map((w, i) => (
          <span key={i}>
            <span className="lp-word-mask"><motion.span className={`lp-word${accent && i === words.length ? " lp-accent" : ""}`} variants={WORD} custom={i}>{w}</motion.span></span>{" "}
          </span>
        ))}
      </motion.h2>
      {lead && <motion.p className="lp-lead" initial={reduced ? false : { opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={VIEW} transition={{ delay: 0.2, duration: 0.6, ease: EASE }}>{lead}</motion.p>}
    </div>
  );
}

/* ---------------------------------------------------------------- 1. hero */

const HEADLINE = ["Turn", "Every", "Visiting", "Card", "Into", "A"];

function Hero({ mock, onExplore }: { mock: ReactNode; onExplore: () => void }) {
  const reduced = useReducedMotion();
  const on = usePointerFx();
  const ref = useRef<HTMLElement>(null);
  const px = useMotionValue(0.5), py = useMotionValue(0.5);
  const sp = { stiffness: 120, damping: 18, mass: 0.7 };
  const rx = useSpring(useTransform(py, [0, 1], [10, -10]), sp);
  const ry = useSpring(useTransform(px, [0, 1], [-14, 14]), sp);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const back = useTransform(scrollYProgress, [0, 1], [0, 180]);
  const fore = useTransform(scrollYProgress, [0, 1], [0, -90]);
  const fade = useTransform(scrollYProgress, [0, 0.8], [1, 0.2]);
  const track = (e: PointerEvent<HTMLElement>) => {
    if (!on) return;
    const r = e.currentTarget.getBoundingClientRect();
    px.set((e.clientX - r.left) / r.width);
    py.set((e.clientY - r.top) / r.height);
  };
  const chips: { t: string; s: string; icon: LucideIcon; z: number; cls: string }[] = [
    { t: "Read by your AI model", s: AI_MODELS.slice(0, 3).join(" · "), icon: ScanLine, z: 90, cls: "c1" },
    { t: "Saved to contacts", s: "Reviewed before saving", icon: Users, z: 60, cls: "c2" },
    { t: "Intro sent", s: "Email or WhatsApp", icon: MessageCircle, z: 120, cls: "c3" },
    { t: "Two-factor sign-in", s: "Encrypted keys", icon: ShieldCheck, z: 40, cls: "c4" },
  ];
  return (
    <section ref={ref} className="lp-hero" id="top" onPointerMove={track} onPointerLeave={() => { px.set(0.5); py.set(0.5); }}>
      <motion.div className="lp-hero-bg" style={reduced ? undefined : { y: back }} aria-hidden="true"><span className="b1" /><span className="b2" /><span className="lp-grid" /></motion.div>
      <div className="lp-wrap lp-hero-grid">
        <motion.div className="lp-hero-copy" style={reduced ? undefined : { y: fore, opacity: fade }}>
          <motion.span className="lp-pill" initial={reduced ? false : { opacity: 0, y: -10, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ delay: 0.1, type: "spring", stiffness: 260, damping: 20 }}>
            <Sparkles aria-hidden /> The AI visiting-card CRM
          </motion.span>
          <h1 className="lp-h1">
            {HEADLINE.map((w, i) => (
              <span key={w + i}>
                <span className="lp-word-mask"><motion.span className="lp-word" initial={reduced ? false : { y: "115%", rotate: 6 }} animate={{ y: "0%", rotate: 0 }} transition={{ delay: 0.2 + i * 0.07, type: "spring", stiffness: 170, damping: 19 }}>{w}</motion.span></span>{" "}
              </span>
            ))}
            <span className="lp-word-mask"><motion.span className="lp-word lp-accent" initial={reduced ? false : { y: "115%", rotate: 6 }} animate={{ y: "0%", rotate: 0 }} transition={{ delay: 0.2 + HEADLINE.length * 0.07, type: "spring", stiffness: 170, damping: 19 }}>Relationship.</motion.span></span>
          </h1>
          <motion.p className="lp-hero-lead" initial={reduced ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.85, duration: 0.6, ease: EASE }}>
            Snap a card in any phone browser. The AI model you choose reads it, you review it, and eCard sends the follow-up by email or WhatsApp before the moment passes.
          </motion.p>
          <motion.div className="lp-cta-row" initial={reduced ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1, duration: 0.6, ease: EASE }}>
            <Magnetic href={SITE.signUp}>Start Free</Magnetic>
            <Magnetic kind="ghost" onClick={onExplore}>See How It Works</Magnetic>
          </motion.div>
          <motion.ul className="lp-hero-facts" initial={reduced ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.2, duration: 0.6 }}>
            <li><Check aria-hidden />50 free scans a month</li><li><Check aria-hidden />14-day Professional trial</li><li><Check aria-hidden />No app to install</li>
          </motion.ul>
        </motion.div>

        <motion.div className="lp-stage" initial={reduced ? false : { opacity: 0, scale: 0.9, rotateX: 20 }} animate={{ opacity: 1, scale: 1, rotateX: 0 }} transition={{ delay: 0.3, duration: 1, ease: EASE }} style={{ transformPerspective: 1400 }}>
          <motion.div className="lp-stage-3d" style={{ rotateX: on ? rx : 0, rotateY: on ? ry : 0, transformPerspective: 1400 }}>
            <div className="lp-stage-screen">{mock}</div>
            {chips.map((c, i) => (
              <motion.div key={c.t} className={`lp-chip ${c.cls}`} style={{ z: c.z }} aria-hidden="true"
                initial={reduced ? false : { opacity: 0, scale: 0.6 }} animate={reduced ? { opacity: 1 } : { opacity: 1, scale: 1, y: [0, -8, 0] }}
                transition={reduced ? undefined : { opacity: { delay: 0.9 + i * 0.15 }, scale: { delay: 0.9 + i * 0.15, type: "spring" }, y: { delay: 1.5 + i * 0.4, duration: 4 + i, repeat: Infinity, ease: "easeInOut" } }}>
                <span className="lp-chip-ico"><c.icon /></span><span><b>{c.t}</b><small>{c.s}</small></span>
              </motion.div>
            ))}
          </motion.div>
          <p className="lp-sample">Sample illustration</p>
        </motion.div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- 2. header-page overview (bento) */

const PAGES: { title: string; href: string; icon: LucideIcon; blurb: string; points: string[]; span: string }[] = [
  { title: "Product", href: "/product/platform-overview", icon: LayoutGrid, blurb: "One workspace from scanned card to sent follow-up.", points: ["AI card scanning", "Contact CRM", "Digital business card"], span: "w2 h2" },
  { title: "Features", href: "/product/platform-overview/all-features", icon: Sparkles, blurb: "Every capability on one list.", points: ["Meeting memory", "Telegram bot", "Link tracking"], span: "" },
  { title: "Integrations", href: "/integrations", icon: Plug, blurb: "Your AI model, your mailbox, your tools.", points: ["Claude, OpenAI, Gemini", "Gmail, Outlook, SMTP", "Webhooks"], span: "" },
  { title: "Pricing", href: "/pricing", icon: Tag, blurb: "Start at ₹0. Upgrade when the cards pile up.", points: ["Free plan", "14-day trial", "Fair Price Guarantee"], span: "w2" },
  { title: "Resources", href: "/resources", icon: BookOpen, blurb: "Guides, help and answers.", points: ["Getting started", "Help centre", "Glossary"], span: "" },
  { title: "About", href: "/about-ecard", icon: Gem, blurb: "Who builds eCard, and why.", points: ["Our story", "Mission & vision", "Awards & recognition"], span: "" },
  { title: "Company", href: "/why-ecard", icon: Building2, blurb: "Why teams choose eCard.", points: ["How it works", "Product tour", "Why eCard"], span: "" },
  { title: "Contact Us", href: "/contact", icon: Contact, blurb: "Talk to a person.", points: ["Sales enquiries", "Support", SITE.salesEmail], span: "" },
];

const WIPE = {
  hidden: { clipPath: "inset(0 100% 0 0 round 24px)" },
  show: (i: number) => ({ clipPath: "inset(0 0% 0 0 round 24px)", transition: { delay: (i % 4) * 0.08 + Math.floor(i / 4) * 0.12, duration: 0.9, ease: [0.77, 0, 0.18, 1] as const } }),
};

function BentoCard({ p, i }: { p: (typeof PAGES)[number]; i: number }) {
  const on = usePointerFx();
  const reduced = useReducedMotion();
  const sx = useMotionValue(-400), sy = useMotionValue(-400);
  return (
    <motion.li className={`lp-bento-item ${p.span}`} variants={reduced ? undefined : WIPE} custom={i}>
      <Link href={p.href} className="lp-bento" onPointerMove={(e) => { if (!on) return; const r = e.currentTarget.getBoundingClientRect(); sx.set(e.clientX - r.left - 160); sy.set(e.clientY - r.top - 160); }}
        onPointerLeave={() => { sx.set(-400); sy.set(-400); }}>
        {on && <motion.span className="lp-spot" style={{ x: sx, y: sy }} aria-hidden="true" />}
        <span className="lp-bento-layer" aria-hidden="true" />
        <span className="lp-bento-top"><span className="lp-bento-ico"><p.icon aria-hidden /></span><span className="lp-bento-go"><ArrowRight aria-hidden /></span></span>
        <span className="lp-bento-t">{p.title}</span>
        <span className="lp-bento-b">{p.blurb}</span>
        <span className="lp-bento-points">{p.points.map((x) => <span key={x}><Check aria-hidden />{x}</span>)}</span>
        <span className="lp-bento-cta">Open {p.title}</span>
      </Link>
    </motion.li>
  );
}

function BentoGrid() {
  const reduced = useReducedMotion();
  return <motion.ul className="lp-bento-grid" initial={reduced ? false : "hidden"} whileInView="show" viewport={VIEW}>{PAGES.map((p, i) => <BentoCard key={p.title} p={p} i={i} />)}</motion.ul>;
}

function Overview() {
  return (
    <section className="lp-sec" id="explore">
      <div className="lp-wrap">
        <Head kicker="Explore eCard" title="Everything on the site," accent="one tap away." lead="A short overview of every page in the header, with a direct link to each one." />
        <BentoGrid />
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- 3. features & security showcase */

function StackCard({ i, n, progress, children, label }: { i: number; n: number; progress: MotionValue<number>; children: ReactNode; label: string }) {
  const reduced = useReducedMotion();
  const mid = (n - 1) / 2;
  const x = useTransform(progress, [0, 1], [0, (i - mid) * 235]);
  const y = useTransform(progress, [0, 1], [i * -16, Math.abs(i - mid) * 18]);
  const rotate = useTransform(progress, [0, 1], [0, (i - mid) * 4]);
  const z = useTransform(progress, [0, 1], [i * -50, 0]);
  return (
    <motion.figure className="lp-stack-card" style={reduced ? undefined : { x, y, rotate, z, zIndex: n - Math.abs(Math.round(i - mid)) }}>
      <figcaption>{label}</figcaption>
      <div className="lp-stack-screen">{children}</div>
    </motion.figure>
  );
}

function SyncBars() {
  const reduced = useReducedMotion();
  return (
    <span className="lp-sync" aria-hidden="true">
      {[0.55, 0.9, 0.4, 0.75, 1, 0.6, 0.85].map((h, i) => (
        <motion.i key={i} style={{ originY: 1 }} initial={{ scaleY: 0.2 }} animate={reduced ? { scaleY: h } : { scaleY: [0.25, h, 0.35, h * 0.8, 0.25] }}
          transition={reduced ? undefined : { duration: 2.4, delay: i * 0.14, repeat: Infinity, ease: "easeInOut" }} />
      ))}
    </span>
  );
}

const SECURITY = [
  { icon: Lock, t: "Encrypted at rest", b: "API keys and secrets are encrypted in storage." },
  { icon: ShieldCheck, t: "Two-factor sign-in", b: "Accounts support 2FA; workspaces keep an audit log." },
  { icon: Users, t: `${ROLES.length} roles`, b: `${ROLES.join(", ")}.` },
  { icon: Mail, t: "Export and delete", b: "Export or delete workspace data for compliance." },
];

function Showcase({ mocks }: { mocks: LandingMocks }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "center 55%"] });
  const fan = useSpring(scrollYProgress, { stiffness: 90, damping: 22 });
  const cards: [ReactNode, string][] = [[mocks.crm, "Contact CRM"], [mocks.scan, "AI card scanning"], [mocks.card, "Digital card"], [mocks.outreach, "WhatsApp follow-ups"]];
  return (
    <section className="lp-sec lp-show" id="how">
      <div className="lp-wrap">
        <Head center kicker="Features & Security" title="From card to contact to conversation," accent="kept safe." lead="Scroll to fan out the workspace: the same records move from scan to CRM to follow-up, behind two-factor sign-in and an audit log." />
        <div ref={ref} className="lp-stack" style={{ perspective: 1400 }}>
          {cards.map(([m, label], i) => <StackCard key={label} i={i} n={cards.length} progress={fan} label={label}>{m}</StackCard>)}
        </div>
        <div className="lp-sec-grid">
          <motion.div className="lp-shield" initial={reduced ? false : { opacity: 0, x: -60 }} whileInView={{ opacity: 1, x: 0 }} viewport={VIEW} transition={{ duration: 0.8, ease: EASE }}>
            <svg viewBox="0 0 120 140" className="lp-shield-svg" aria-hidden="true">
              <motion.path d="M60 8l44 18v34c0 32-19 56-44 70C35 116 16 92 16 60V26z" fill="none" stroke="currentColor" strokeWidth="4" strokeLinejoin="round"
                initial={{ pathLength: reduced ? 1 : 0 }} whileInView={{ pathLength: 1 }} viewport={VIEW} transition={{ duration: 1.4, ease: "easeInOut" }} />
              <motion.rect x="42" y="62" width="36" height="30" rx="6" fill="none" stroke="currentColor" strokeWidth="4"
                initial={{ pathLength: reduced ? 1 : 0 }} whileInView={{ pathLength: 1 }} viewport={VIEW} transition={{ delay: 0.9, duration: 0.8 }} />
              <motion.path d="M49 62v-9a11 11 0 0 1 22 0v9" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round"
                initial={{ pathLength: reduced ? 1 : 0 }} whileInView={{ pathLength: 1 }} viewport={VIEW} transition={{ delay: 1.4, duration: 0.6 }} />
            </svg>
            <div><b className="lp-shield-t">Your contacts stay yours</b><p>Contacts sync to your own tools as they are saved.</p><SyncBars /></div>
          </motion.div>
          <ul className="lp-sec-list">
            {SECURITY.map((s, i) => (
              <motion.li key={s.t} initial={reduced ? false : { opacity: 0, x: 60 }} whileInView={{ opacity: 1, x: 0 }} viewport={VIEW} transition={{ delay: i * 0.1, duration: 0.7, ease: EASE }}>
                <span className="lp-sec-ico"><s.icon aria-hidden /></span><span><b>{s.t}</b><small>{s.b}</small></span>
              </motion.li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
/* ---------------------------------------------------------------- 4. integrations marquee */

function MarqueeRow({ items, reverse }: { items: LandingProps["integrations"]; reverse?: boolean }) {
  return (
    <div className={`lp-marquee${reverse ? " is-rev" : ""}`}>
      <ul className="lp-marquee-track">
        {[...items, ...items].map((it, i) => (
          <li key={it.href + i} aria-hidden={i >= items.length || undefined}>
            <Link href={it.href} tabIndex={i >= items.length ? -1 : undefined} className="lp-logo"><span className="lp-logo-mark">{it.name.slice(0, 2)}</span><span><b>{it.name}</b><small>{it.kind}</small></span></Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Integrations({ items }: { items: LandingProps["integrations"] }) {
  const reduced = useReducedMotion();
  const half = Math.ceil(items.length / 2);
  return (
    <section className="lp-sec lp-int">
      <div className="lp-wrap"><Head kicker="Integrations" title={`${items.length} tools,`} accent="already connected." lead="AI models that read your cards, mailboxes that send your intros, messaging, Google tools and payments." /></div>
      <motion.div initial={reduced ? false : { opacity: 0, x: -120 }} whileInView={{ opacity: 1, x: 0 }} viewport={VIEW} transition={{ duration: 0.9, ease: EASE }}><MarqueeRow items={items.slice(0, half)} /></motion.div>
      <motion.div initial={reduced ? false : { opacity: 0, x: 120 }} whileInView={{ opacity: 1, x: 0 }} viewport={VIEW} transition={{ duration: 0.9, delay: 0.1, ease: EASE }}><MarqueeRow items={items.slice(half)} reverse /></motion.div>
      <div className="lp-wrap lp-cta-row is-c"><Magnetic href="/integrations" kind="ghost">Browse The Integrations Directory</Magnetic></div>
    </section>
  );
}

/* ---------------------------------------------------------------- 5. stats & recognition */

/** Counts 0 → `to` once the number is on screen; `delay` staggers it with its card's entrance. */
function Counter({ to, suffix = "", delay = 0 }: { to: number; suffix?: string; delay?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const reduced = useReducedMotion();
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!inView) return;
    if (reduced) { const t = setTimeout(() => setN(to), 0); return () => clearTimeout(t); }
    const c = animate(0, to, { duration: 1.5, delay, ease: [0.16, 1, 0.3, 1], onUpdate: (v) => setN(Math.round(v)) });
    return () => c.stop();
  }, [inView, reduced, to, delay]);
  // Screen readers get the final value at once, not every step.
  return <span ref={ref} aria-label={`${to.toLocaleString("en-IN")}${suffix}`}><span aria-hidden="true">{n.toLocaleString("en-IN")}{suffix}</span></span>;
}

/** Pointer tilt + a soft glow that follows the pointer (moved by transform); a fine pointer only. */
function useTiltGlow(max = 10) {
  const on = usePointerFx();
  const rx = useSpring(0, { stiffness: 160, damping: 18 }), ry = useSpring(0, { stiffness: 160, damping: 18 });
  const gx = useMotionValue(0), gy = useMotionValue(0);
  const move = (e: PointerEvent<HTMLElement>) => {
    if (!on) return;
    const r = e.currentTarget.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
    ry.set((px - 0.5) * max * 2); rx.set(-(py - 0.5) * max * 2); gx.set(e.clientX - r.left); gy.set(e.clientY - r.top);
  };
  const leave = () => { rx.set(0); ry.set(0); };
  return { on, rx, ry, gx, gy, move, leave };
}

const METRIC_IN = {
  hidden: { opacity: 0, y: 36, scale: 0.94 },
  show: (i: number) => ({ opacity: 1, y: 0, scale: 1, transition: { delay: i * 0.08, duration: 0.7, ease: EASE } }),
};

function MetricCard({ m, i }: { m: TrustMetric; i: number }) {
  const t = useTiltGlow(9);
  return (
    <motion.li className="lp-metric" variants={METRIC_IN} custom={i}
      style={{ rotateX: t.on ? t.rx : 0, rotateY: t.on ? t.ry : 0, transformPerspective: 900 }}
      whileHover={t.on ? { y: -6 } : undefined} onPointerMove={t.move} onPointerLeave={t.leave}>
      {t.on && <motion.span className="lp-metric-glow" style={{ x: t.gx, y: t.gy }} aria-hidden="true" />}
      <b className="lp-metric-num"><Counter to={m.value} suffix={m.suffix} delay={0.15 + i * 0.08} /></b>
      <span className="lp-metric-label">{m.label}</span>
      {m.detail && <small className="lp-metric-detail">{m.detail}</small>}
    </motion.li>
  );
}

const BADGE_IN = {
  hidden: { opacity: 0, y: 28, clipPath: "inset(0% 0% 100% 0% round 20px)" },
  show: (i: number) => ({ opacity: 1, y: 0, clipPath: "inset(0% 0% 0% 0% round 20px)", transition: { delay: 0.1 + i * 0.07, duration: 0.75, ease: EASE } }),
};

const AWARDS_PAGE = "/about-ecard/awards-and-recognition";

/** Front: platform + status. Back (hover / keyboard focus, fine pointer only): the detail and where to read more. */
function BadgeCard({ b, i, flip }: { b: TrustBadge; i: number; flip: boolean }) {
  const verified = b.status === "verified";
  const status = verified ? `Verified · ${b.year}` : "Working towards";
  const rating = b.rating ? `${b.rating.value} / ${b.rating.scale}${b.rating.count ? ` · ${b.rating.count.toLocaleString("en-IN")} reviews` : ""}` : null;
  return (
    <motion.li className="lp-badge" variants={BADGE_IN} custom={i}>
      <Link href={`${AWARDS_PAGE}#${verified ? "featured" : "platforms"}`} className={`lp-badge-card${flip ? " can-flip" : ""}`} data-status={b.status}>
        <span className="lp-badge-inner">
          <span className="lp-badge-face is-front">
            <span className="lp-badge-mark" aria-hidden="true">{b.mark}</span>
            <b>{b.platform}</b>
            <small>{verified ? b.title : b.category}</small>
            <span className="lp-badge-status">{status}</span>
            <span className="lp-badge-glint" aria-hidden="true" />
          </span>
          <span className="lp-badge-face is-back" aria-hidden={flip ? undefined : true}>
            <span className="lp-badge-status">{status}</span>
            {verified
              ? <><b>{b.title}</b>{rating ? <small>Rated {rating}</small> : <small>Issued by {b.platform}</small>}</>
              : <><b>{b.platform}</b><small>No rating is shown until reviews are published here.</small></>}
            <span className="lp-badge-more">View on Awards &amp; Recognition <ArrowRight aria-hidden /></span>
          </span>
        </span>
      </Link>
    </motion.li>
  );
}

function Trust({ data }: { data: TrustData }) {
  const reduced = useReducedMotion();
  const fine = useFinePointer();
  const { metrics, badges, source } = useTrustData(data);
  const live = source.badges === "live";
  return (
    <section className="lp-sec lp-trust" data-source={`${source.metrics}-${source.badges}`}>
      <div className="lp-trust-mesh" aria-hidden="true"><span /><span /><span /></div>
      <div className="lp-wrap">
        <Head dark kicker="By The Numbers" title="Real limits," accent="no made-up metrics." lead={source.metrics === "live" ? "Published product metrics, updated as they change." : "Every number here is a published product fact."} />
        <motion.ul className="lp-metrics" initial={reduced ? false : "hidden"} whileInView="show" viewport={VIEW}>
          {metrics.map((m, i) => <MetricCard key={m.id} m={m} i={i} />)}
        </motion.ul>

        <div className="lp-recog">
          <motion.div className="lp-recog-head" initial={reduced ? false : { opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={VIEW} transition={{ duration: 0.6, ease: EASE }}>
            <span className="lp-kicker">{live ? "Verified Recognition" : "Review Platforms"}</span>
            <h3>Recognition, earned the honest way</h3>
            <p>{live
              ? "Awards and ratings eCard has been given, each with a public page where it can be checked."
              : "The independent review platforms eCard is working towards. Ratings and badges appear here only once they are issued."}</p>
            <Link href={AWARDS_PAGE} className="lp-link">Awards &amp; Recognition <ArrowRight aria-hidden /></Link>
          </motion.div>
          <motion.ul className="lp-badges" initial={reduced ? false : "hidden"} whileInView="show" viewport={VIEW}>
            {badges.map((b, i) => <BadgeCard key={b.id} b={b} i={i} flip={fine && !reduced} />)}
          </motion.ul>
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- 6. pricing preview */

function Pricing() {
  const [cycle, setCycle] = useState<"monthly" | "yearly">("monthly");
  const reduced = useReducedMotion();
  const plans = PLANS.filter((p) => ["free", "starter", "professional"].includes(p.id));
  return (
    <section className="lp-sec" id="pricing">
      <div className="lp-wrap">
        <Head center kicker="Pricing" title="Start free." accent="Grow when you need to." lead={PRICING_NOTES.currency} />
        <div className="lp-toggle" role="radiogroup" aria-label="Billing cycle">
          {(["monthly", "yearly"] as const).map((c) => (
            <button key={c} type="button" role="radio" aria-checked={cycle === c} onClick={() => setCycle(c)} className={cycle === c ? "is-on" : ""}>
              {cycle === c && <motion.span layoutId="lp-toggle-pill" className="lp-toggle-pill" transition={{ type: "spring", stiffness: 420, damping: 32 }} />}
              <span className="lp-toggle-t">{c === "monthly" ? "Monthly" : "Yearly"}{c === "yearly" && <em>Save ~2 months</em>}</span>
            </button>
          ))}
        </div>
        <ul className="lp-plans">
          {plans.map((p, i) => (
            <motion.li key={p.id} className={p.popular ? "is-pop" : ""} initial={reduced ? false : { opacity: 0, y: 60, scale: 0.94 }} whileInView={{ opacity: 1, y: 0, scale: 1 }} viewport={VIEW}
              transition={{ delay: i * 0.1, type: "spring", stiffness: 140, damping: 18 }} whileHover={reduced ? undefined : { y: -8 }} whileTap={{ scale: 0.98 }}>
              {p.popular && <span className="lp-plan-flag">Recommended</span>}
              <h3>{p.name}</h3>
              <p className="lp-plan-aud">{p.audience}</p>
              <p className="lp-plan-price"><b>{p.price === 0 ? "₹0" : `₹${p.price!.toLocaleString("en-IN")}`}</b><span>/month</span></p>
              <p className="lp-plan-note">{cycle === "yearly" && p.price ? "Monthly price shown · billed yearly, saving about two months · exact total at checkout" : p.price ? "Billed monthly · cancel any time" : "Free for good"}</p>
              <ul>{[`${p.users} users`, `${p.storage} storage`, `${p.scans} scans a month`, ...p.extras.slice(0, 2)].map((f) => <li key={f}><Check aria-hidden />{f}</li>)}</ul>
              <a href={p.cta.href} className={`lp-btn ${p.popular ? "lp-btn-primary" : "lp-btn-ghost"} lp-plan-cta`}>{p.cta.label}</a>
            </motion.li>
          ))}
        </ul>
        <div className="lp-cta-row is-c">
          <Magnetic href="/pricing" kind="ghost">Compare All Plans</Magnetic>
          <Magnetic href="/pricing/deals_and_offers" kind="ghost">Deals &amp; Offers</Magnetic>
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- 7. CTA banner */

function FinalCta() {
  const ref = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const s1 = useTransform(scrollYProgress, [0, 1], [80, -80]);
  const s2 = useTransform(scrollYProgress, [0, 1], [140, -140]);
  const s3 = useTransform(scrollYProgress, [0, 1], [-60, 60]);
  const r1 = useTransform(scrollYProgress, [0, 1], [-14, 6]);
  const r2 = useTransform(scrollYProgress, [0, 1], [10, -8]);
  return (
    <section ref={ref} className="lp-final">
      <div className="lp-wrap">
        <motion.div className="lp-final-box" initial={reduced ? false : { opacity: 0, scale: 0.92, y: 40 }} whileInView={{ opacity: 1, scale: 1, y: 0 }} viewport={VIEW} transition={{ duration: 0.9, ease: EASE }}>
          <span className="lp-mesh" aria-hidden="true"><i /><i /><i /></span>
          {!reduced && <>
            <motion.span className="lp-sheet a" style={{ y: s1, rotate: r1 }} aria-hidden="true" />
            <motion.span className="lp-sheet b" style={{ y: s2, rotate: r2 }} aria-hidden="true" />
            <motion.span className="lp-sheet c" style={{ y: s3 }} aria-hidden="true" />
          </>}
          <div className="lp-final-in">
            <span className="lp-kicker is-light">Start today</span>
            <h2 className="lp-final-h">Scan today&apos;s cards. <em>Follow up tonight.</em></h2>
            <p>50 free scans a month · No card required · 14-day Professional trial</p>
            <div className="lp-cta-row is-c"><Magnetic href={SITE.signUp} kind="light">Start Free</Magnetic><Magnetic href="/book-a-demo" kind="ghost">Book A Demo</Magnetic></div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- page */

export function Landing({ mocks, footer, integrations, trust }: LandingProps) {
  const explore = () => scrollToId("explore");
  // Each visit opens at the top (no restored scroll from a previous page).
  useEffect(() => { if (!location.hash) window.scrollTo(0, 0); }, []);
  return (
    <div className="lp" data-no-typing="">
      <LandingIntro onExplore={explore} />
      <Hero mock={mocks.scan} onExplore={explore} />
      <Overview />
      <Showcase mocks={mocks} />
      <Integrations items={integrations} />
      <Trust data={trust} />
      <Pricing />
      <FinalCta />
      {footer}
    </div>
  );
}
