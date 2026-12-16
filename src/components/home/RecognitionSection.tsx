"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { AnimatePresence, MotionConfig, motion, useInView, useReducedMotion } from "motion/react";
import { ArrowRight, ChevronLeft, ChevronRight, ShieldCheck } from "lucide-react";
import { platforms, recognitionThemes, verifiedAwards, type Recognition } from "@/content/recognition";
import { Medallion } from "@/components/recognition/AwardBadge";
import "@/styles/kit/recognition.css";
import "@/styles/kit/recognition-home.css";

const ROTATE_MS = 5200;
const EASE = [0.22, 1, 0.36, 1] as const;
/** Verified awards first, then the review platforms eCard tracks. Nothing here is made up: it is all src/content/recognition.ts. */
const ITEMS: Recognition[] = [...verifiedAwards, ...platforms];
const two = (n: number) => String(n).padStart(2, "0");

/** Status line shown on every card, so a tracked platform can never read as an award. */
const statusOf = (r: Recognition) => (r.status === "verified" ? "Verified Award" : "Tracked Platform");

function Featured({ item, dir, reduce }: { item: Recognition; dir: number; reduce: boolean }) {
  const ref = useRef<HTMLElement>(null);
  const verified = item.status === "verified";
  const onMove = (e: PointerEvent<HTMLElement>) => {
    const el = ref.current;
    if (!el || reduce || e.pointerType !== "mouse") return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty("--rx", `${(-y * 6).toFixed(2)}deg`);
    el.style.setProperty("--ry", `${(x * 8).toFixed(2)}deg`);
    el.style.setProperty("--mx", `${((x + 0.5) * 100).toFixed(1)}%`);
    el.style.setProperty("--my", `${((y + 0.5) * 100).toFixed(1)}%`);
  };
  const onLeave = () => { ref.current?.style.setProperty("--rx", "0deg"); ref.current?.style.setProperty("--ry", "0deg"); };
  return (
    <motion.article ref={ref} key={item.id} className={`rh-feature ${verified ? "is-verified" : "is-tracked"}`} aria-roledescription="slide"
      initial={reduce ? false : { opacity: 0, x: dir * 56, rotateY: dir * -10, scale: 0.96 }} animate={{ opacity: 1, x: 0, rotateY: 0, scale: 1 }}
      exit={reduce ? undefined : { opacity: 0, x: dir * -56, rotateY: dir * 10, scale: 0.96 }} transition={{ duration: 0.5, ease: EASE }}
      onPointerMove={onMove} onPointerLeave={onLeave}>
      <span className="rh-sweep" aria-hidden="true" />
      <span className={`rh-pill ${verified ? "is-ok" : ""}`}><i aria-hidden="true" />{statusOf(item)}</span>
      <div className="rh-medal"><Medallion tone={verified ? "gold" : "silver"} size={132}>{item.mark}</Medallion></div>
      <p className="rh-plat">{item.platform}</p>
      <h3>{item.title}</h3>
      <p className="rh-cat">{item.category}{verified && item.year ? ` · ${item.year}` : ""}</p>
      <p className="rh-desc">{item.description}</p>
      {verified && item.proofUrl
        ? <a className="rh-proof" href={item.proofUrl} target="_blank" rel="noopener noreferrer">Verify on {item.platform}<ArrowRight aria-hidden /><span className="sr-only"> (opens in a new tab)</span></a>
        : <p className="rh-note">{verified ? "Proof link coming soon." : "Not an award. No rating is shown until one is verified."}</p>}
    </motion.article>
  );
}

/**
 * Home-page recognition carousel, directly under the hero. One featured card with two supporting cards,
 * arrows, dots and a counter. Rotates every 5.2 s while on screen, pauses on hover or keyboard focus,
 * and stays still (with instant transitions) when the visitor prefers reduced motion.
 */
export function RecognitionSection({ awardsHref = "/about/awards" }: { awardsHref?: string }) {
  const reduce = !!useReducedMotion();
  const root = useRef<HTMLElement>(null);
  const inView = useInView(root, { margin: "0px 0px -10% 0px" });
  const [active, setActive] = useState(0);
  const [dir, setDir] = useState(1);
  const [paused, setPaused] = useState(false);
  const n = ITEMS.length;

  const go = useCallback((to: number, d?: number) => {
    setDir(d ?? (to >= active ? 1 : -1));
    setActive(((to % n) + n) % n);
  }, [active, n]);

  useEffect(() => {
    if (!inView || paused || reduce || n < 2) return;
    const t = window.setTimeout(() => { setDir(1); setActive((a) => (a + 1) % n); }, ROTATE_MS);
    return () => window.clearTimeout(t);
  }, [active, inView, paused, reduce, n]);

  const side = [1, 2].map((k) => ITEMS[(active + k) % n]).filter((r, i, a) => n > i + 1 && a.findIndex((x) => x.id === r.id) === i);
  const stats: [string, string][] = [[String(verifiedAwards.length), "Verified awards"], [String(platforms.length), "Review platforms tracked"], [String(recognitionThemes.length), "Categories we are working towards"]];

  return (
    <MotionConfig reducedMotion="user">
      <section ref={root} className="rc-page rh-sec" aria-labelledby="rh-h" data-no-typing="">
        <div className="rh-glow" aria-hidden="true" />
        <div className="rh-wrap">
          <motion.div className="rh-copy" initial={reduce ? false : { opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.2 }} transition={{ duration: 0.6, ease: EASE }}>
            <p className="rc-eyebrow"><span aria-hidden="true" />Awards &amp; Recognition</p>
            <h2 id="rh-h">Recognised For <em>Excellence</em></h2>
            <p className="rh-lede">We list recognition here only when it can be checked. Platforms where customers may review eCard are shown as tracked platforms, never as awards.</p>
            <p className="rh-verify"><ShieldCheck aria-hidden />An award is marked verified only with its year and a public proof link from the issuer.</p>
            <dl className="rh-stats">
              {stats.map(([v, l]) => <div key={l}><dt>{v}</dt><dd>{l}</dd></div>)}
            </dl>
            <Link href={awardsHref} className="rc-btn rc-btn-primary rh-cta">Explore All Recognition<ArrowRight aria-hidden /></Link>
          </motion.div>

          <div className="rh-stage" role="group" aria-roledescription="carousel" aria-label="Recognition and review platforms"
            onPointerEnter={() => setPaused(true)} onPointerLeave={() => setPaused(false)}
            onFocus={() => setPaused(true)} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setPaused(false); }}>
            <div className="rh-featwrap" aria-live="off">
              <AnimatePresence mode="wait" initial={false} custom={dir}><Featured key={ITEMS[active].id} item={ITEMS[active]} dir={dir} reduce={reduce} /></AnimatePresence>
            </div>
            {side.length > 0 && (
              <div className="rh-side">
                {side.map((r) => (
                  <motion.button key={r.id} type="button" className="rh-mini" onClick={() => go(ITEMS.findIndex((x) => x.id === r.id), 1)}
                    whileHover={reduce ? undefined : { y: -4 }} whileTap={reduce ? undefined : { scale: 0.98 }} aria-label={`Show ${r.platform}, ${statusOf(r)}`}>
                    <span className="rh-mini-mono" aria-hidden="true">{r.mark}</span>
                    <span className="rh-mini-txt"><b>{r.platform}</b><small>{statusOf(r)}</small></span>
                    <ArrowRight aria-hidden />
                  </motion.button>
                ))}
              </div>
            )}
            {n > 1 && (
              <div className="rh-ctrl">
                <button type="button" className="rh-arrow" onClick={() => go(active - 1, -1)} aria-label="Previous"><ChevronLeft aria-hidden /></button>
                <div className="rh-dots" role="group" aria-label="Choose a card">
                  {ITEMS.map((r, i) => <button key={r.id} type="button" className={i === active ? "is-on" : ""} onClick={() => go(i)} aria-label={`${r.platform}, ${i + 1} of ${n}`} aria-current={i === active || undefined} />)}
                </div>
                <span className="rh-count" aria-hidden="true">{two(active + 1)} / {two(n)}</span>
                <button type="button" className="rh-arrow" onClick={() => go(active + 1, 1)} aria-label="Next"><ChevronRight aria-hidden /></button>
              </div>
            )}
          </div>
        </div>
      </section>
    </MotionConfig>
  );
}
