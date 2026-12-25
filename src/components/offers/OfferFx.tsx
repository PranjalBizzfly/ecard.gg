"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from "motion/react";
import { RotateCcw } from "lucide-react";
import type { Offer, OfferPerk, OfferStep } from "@/content/offers";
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

/** Days, hours, minutes and seconds to the end (live) or start (upcoming). */
export function OfferCountdown({ offer }: { offer: Offer }) {
  const s = useOfferStatus(offer);
  const [now, setNow] = useState(0);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const t = setInterval(tick, 1000);
    return () => { clearTimeout(first); clearInterval(t); };
  }, []);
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

/** A card that leans toward the pointer in 3D, with a spotlight sheen that follows it. */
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
      onPointerMove={on ? (e) => { const r = e.currentTarget.getBoundingClientRect(); px.set((e.clientX - r.left) / r.width); py.set((e.clientY - r.top) / r.height); } : undefined}
      onPointerLeave={on ? () => { px.set(0.5); py.set(0.5); } : undefined}
    >
      {children}
      {on && <motion.span aria-hidden className="of-sheen" style={{ backgroundImage: sheen }} />}
    </motion.div>
  );
}

/** Front: the headline perk. Back: exact terms, billing cycle and verification notes. */
export function FlipCard({ perk, index }: { perk: OfferPerk; index: number }) {
  const [flipped, setFlipped] = useState(false);
  const calm = useReducedMotion();
  const id = `perk-${index}`;
  return (
    <li className="of-flip" data-flipped={flipped || undefined} data-calm={calm || undefined}>
      <button type="button" className="of-flip-btn" aria-pressed={flipped} aria-controls={`${id}-back`} onClick={() => setFlipped((f) => !f)}>
        <span className="sr-only">{flipped ? "Show the perk" : "Show the exact terms"}: </span>
        <span className="of-flip-inner">
          <span className="of-face of-front" aria-hidden={flipped}>
            <span className="of-front-k">Perk {index + 1}</span>
            <b className="of-front-v">{perk.value}</b>
            <span className="of-front-t">{perk.front}</span>
            <span className="of-flip-hint"><RotateCcw aria-hidden /> Tap for terms</span>
          </span>
          <span className="of-face of-back" id={`${id}-back`} aria-hidden={!flipped}>
            <span className="of-back-h">{perk.front}</span>
            <span className="of-back-row"><em>Terms</em>{perk.terms}</span>
            <span className="of-back-row"><em>Billing</em>{perk.billing}</span>
            <span className="of-back-row"><em>Verification</em>{perk.verify}</span>
          </span>
        </span>
      </button>
    </li>
  );
}

function Ticket({ step, i, n, progress, on }: { step: OfferStep; i: number; n: number; progress: MotionValue<number>; on: boolean }) {
  // Tickets start stacked with depth, then deal out into a row as the section scrolls through; reverses on scroll up.
  const from = (i - (n - 1) / 2) * -100;
  const x = useTransform(progress, [0, 0.55], [`${from}%`, "0%"]);
  const y = useTransform(progress, [0, 0.55], [i * -14, 0]);
  const z = useTransform(progress, [0, 0.55], [i * -60, 0]);
  const rotate = useTransform(progress, [0, 0.55], [(i - 1) * 5, 0]);
  const opacity = useTransform(progress, [0, 0.25], [i === 0 ? 1 : 0.55, 1]);
  return (
    <motion.li className="of-ticket" style={on ? { x, y, z, rotate, opacity } : undefined}>
      <span className="of-ticket-n">{String(i + 1).padStart(2, "0")}</span>
      <h3>{step.title}</h3>
      <p>{step.body}</p>
    </motion.li>
  );
}

/** Redemption steps as layered tickets, scrubbed by scroll on wide screens. */
export function TicketStack({ steps }: { steps: OfferStep[] }) {
  const ref = useRef<HTMLOListElement>(null);
  const calm = useReducedMotion();
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const set = () => setWide(mq.matches);
    set();
    mq.addEventListener("change", set);
    return () => mq.removeEventListener("change", set);
  }, []);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "center center"] });
  const on = wide && !calm;
  return (
    <ol ref={ref} className="of-tickets" style={{ perspective: 1200 }}>
      {steps.map((s, i) => <Ticket key={s.title} step={s} i={i} n={steps.length} progress={scrollYProgress} on={on} />)}
    </ol>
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
