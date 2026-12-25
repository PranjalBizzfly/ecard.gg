"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import { Check, Copy, Link2 } from "lucide-react";
import type { Offer } from "@/content/offers";
import { campaignEnd, campaignStart, dealStatus, validity, type DealStatus } from "@/lib/offers";
import { useBusinessDay } from "@/lib/use-business-day";
import { useIsClient } from "@/lib/use-client";

/**
 * Offer page and hub motion. Transform and opacity only (GPU-composited). Tilt follows a fine pointer
 * only, so touch scrolling never fights it; everything is still with prefers-reduced-motion.
 */

/** True on a device with a mouse or trackpad. */
function useFinePointer() {
  const [fine, setFine] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(hover: hover) and (pointer: fine)");
    const set = () => setFine(mq.matches);
    set();
    mq.addEventListener("change", set);
    return () => mq.removeEventListener("change", set);
  }, []);
  return fine;
}

/** Status from the visitor's real day; null in prerendered HTML, which may be older than today. */
export function useOfferStatus(o: Pick<Offer, "startDate" | "endDate">): DealStatus | null {
  const today = useBusinessDay();
  return useIsClient() ? dealStatus(o, today) : null;
}

const LABEL: Record<DealStatus, string> = { live: "Live Now", upcoming: "Upcoming", expired: "Ended" };

export function StatusPill({ offer, className = "" }: { offer: Pick<Offer, "startDate" | "endDate">; className?: string }) {
  const s = useOfferStatus(offer);
  return <span className={`of-pill ${className}`} data-status={s ?? "pending"}>{s ? LABEL[s] : "Dated Offer"}</span>;
}

/** Wall clock, ticking in the browser; 0 in prerendered HTML. */
function useNow(every = 1000) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const t = setInterval(tick, every);
    return () => { clearTimeout(first); clearInterval(t); };
  }, [every]);
  return now;
}

/** Days, hours, minutes and seconds to the end (live) or start (upcoming). */
export function OfferCountdown({ offer }: { offer: Offer }) {
  const s = useOfferStatus(offer);
  const now = useNow();
  if (!s || !now || s === "expired") return <p className="of-valid">Valid {validity(offer)}</p>;
  const target = s === "live" ? campaignEnd(offer) : campaignStart(offer);
  const left = Math.max(0, Math.floor((target.getTime() - now) / 1000));
  const parts: [string, number][] = [["Days", Math.floor(left / 86400)], ["Hours", Math.floor(left / 3600) % 24], ["Mins", Math.floor(left / 60) % 60], ["Secs", left % 60]];
  return (
    <div className="of-count-wrap">
      <p className="of-count-label">{s === "live" ? "Ends in" : "Starts in"}</p>
      <div className="of-count" role="timer" aria-label={s === "live" ? "Time left" : "Time until it starts"}>
        {parts.map(([k, n]) => <div key={k}><b>{String(n).padStart(2, "0")}</b><span>{k}</span></div>)}
      </div>
      <p className="of-valid">Valid {validity(offer)}</p>
    </div>
  );
}

/** One line for a card: "Ends in 1d 06h 12m" or "Starts in 2d 04h 30m"; the dates until the browser knows the day. */
export function ShortCountdown({ offer }: { offer: Offer }) {
  const s = useOfferStatus(offer);
  const now = useNow(30000);
  if (!s || !now || s === "expired") return <span className="of-sc">{validity(offer)}</span>;
  const left = Math.max(0, Math.floor(((s === "live" ? campaignEnd(offer) : campaignStart(offer)).getTime() - now) / 60000));
  const d = Math.floor(left / 1440), h = Math.floor(left / 60) % 24, m = left % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return <span className="of-sc" data-status={s}>{s === "live" ? "Ends in" : "Starts in"} <b>{d}d {pad(h)}h {pad(m)}m</b></span>;
}

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Older browsers and insecure contexts: a hidden textarea and execCommand.
    const t = document.createElement("textarea");
    t.value = text; t.setAttribute("readonly", ""); t.style.position = "fixed"; t.style.opacity = "0";
    document.body.appendChild(t); t.select();
    const ok = document.execCommand("copy");
    t.remove();
    return ok;
  }
}

/**
 * Promo code pill with one-click copy. eCard publishes no promo code yet, so without an approved `code`
 * the pill says "No code needed" and the button copies the offer page link instead.
 */
export function CopyCode({ code, link, label }: { code?: string; link: string; label: string }) {
  const [done, setDone] = useState(false);
  const calm = useReducedMotion();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = async () => {
    const ok = await copyText(code ?? new URL(link, location.origin).href);
    if (!ok) return;
    setDone(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setDone(false), 1800);
  };
  return (
    <span className="of-code" data-has-code={code ? "" : undefined}>
      <span className="of-code-v">{code ? <><small>Code</small><b>{code}</b></> : <b>No code needed</b>}</span>
      <motion.button type="button" className="of-code-btn" onClick={copy} whileTap={calm ? undefined : { scale: 0.94 }} data-done={done || undefined}
        aria-label={code ? `Copy code ${code} for ${label}` : `Copy the link to ${label}`}>
        {done ? <Check aria-hidden /> : code ? <Copy aria-hidden /> : <Link2 aria-hidden />}
        <span>{done ? "Copied" : code ? "Copy" : "Copy link"}</span>
      </motion.button>
      <span className="sr-only" aria-live="polite">{done ? (code ? "Code copied" : "Link copied") : ""}</span>
    </span>
  );
}

/** A card that leans toward the pointer in 3D and lifts, with a spotlight sheen that follows it. */
export function TiltCard({ children, className = "", max = 10, style }: { children: ReactNode; className?: string; max?: number; style?: CSSProperties }) {
  const fine = useFinePointer();
  const calm = useReducedMotion();
  const on = fine && !calm;
  const px = useMotionValue(0.5), py = useMotionValue(0.5);
  const spring = { stiffness: 180, damping: 20, mass: 0.6 };
  const rx = useSpring(useTransform(py, [0, 1], [max, -max]), spring);
  const ry = useSpring(useTransform(px, [0, 1], [-max, max]), spring);
  const gx = useTransform(px, (v) => `${v * 100}%`), gy = useTransform(py, (v) => `${v * 100}%`);
  const sheen = useMotionTemplate`radial-gradient(420px circle at ${gx} ${gy}, var(--of-sheen), transparent 60%)`;
  return (
    <motion.div
      className={`of-tilt ${className}`}
      style={{ ...style, rotateX: on ? rx : 0, rotateY: on ? ry : 0, transformPerspective: 1000 }}
      whileHover={on ? { y: -5 } : undefined}
      onPointerMove={on ? (e) => { const r = e.currentTarget.getBoundingClientRect(); px.set((e.clientX - r.left) / r.width); py.set((e.clientY - r.top) / r.height); } : undefined}
      onPointerLeave={on ? () => { px.set(0.5); py.set(0.5); } : undefined}
    >
      {children}
      {on && <motion.span aria-hidden className="of-sheen" style={{ backgroundImage: sheen }} />}
    </motion.div>
  );
}

/** Children rise in one at a time as they scroll into view. */
export function Reveal({ children, i = 0, className = "" }: { children: ReactNode; i?: number; className?: string }) {
  const calm = useReducedMotion();
  return (
    <motion.li className={className} initial={calm ? false : { opacity: 0, y: 26, rotateX: -12 }} whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
      viewport={{ once: true, margin: "0px 0px -60px 0px" }} transition={{ duration: 0.6, delay: (i % 3) * 0.08, ease: [0.22, 1, 0.36, 1] }}
      style={{ transformPerspective: 800 }}>
      {children}
    </motion.li>
  );
}
