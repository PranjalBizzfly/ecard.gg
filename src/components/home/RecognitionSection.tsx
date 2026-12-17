"use client";

import Link from "next/link";
import { useCallback, useState, type PointerEvent } from "react";
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from "motion/react";
import { ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight, ShieldCheck } from "lucide-react";
import { platforms, recognitionThemes, verifiedAwards, type Recognition } from "@/content/recognition";
import { Medallion } from "@/components/recognition/AwardBadge";
import "@/styles/kit/recognition.css";
import "@/styles/kit/recognition-home.css";

const EASE = [0.22, 1, 0.36, 1] as const;
/** Verified awards first, then the review platforms eCard tracks. Nothing here is made up: it is all src/content/recognition.ts. */
const ITEMS: Recognition[] = [...verifiedAwards, ...platforms];
const two = (n: number) => String(n).padStart(2, "0");

/** Status line shown on every card, so a tracked platform can never read as an award. */
const statusOf = (r: Recognition) => (r.status === "verified" ? "Verified Award" : "Tracked Platform");
/** Where a card's "Inspect" link goes on the awards page: verified awards or review platforms. */
const anchorOf = (r: Recognition) => (r.status === "verified" ? "#featured" : "#platforms");
const inspectLabel = (r: Recognition) => (r.status === "verified" ? "Inspect Award" : "Inspect Platform");

/**
 * Pointer tilt + specular sheen for a card. Mouse only (touch and pen never tilt); CSS also switches the
 * tilt off on devices without a fine hovering pointer and when reduced motion is on.
 */
function tiltHandlers(reduce: boolean, maxX = 6, maxY = 8) {
  const onPointerMove = (e: PointerEvent<HTMLElement>) => {
    const el = e.currentTarget;
    if (reduce || e.pointerType !== "mouse") return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty("--rx", `${(-y * maxX).toFixed(2)}deg`);
    el.style.setProperty("--ry", `${(x * maxY).toFixed(2)}deg`);
    el.style.setProperty("--mx", `${((x + 0.5) * 100).toFixed(1)}%`);
    el.style.setProperty("--my", `${((y + 0.5) * 100).toFixed(1)}%`);
  };
  const onPointerLeave = (e: PointerEvent<HTMLElement>) => { e.currentTarget.style.setProperty("--rx", "0deg"); e.currentTarget.style.setProperty("--ry", "0deg"); };
  return { onPointerMove, onPointerLeave };
}

function Pill({ item }: { item: Recognition }) {
  return <span className={`rh-pill ${item.status === "verified" ? "is-ok" : ""}`}><i aria-hidden="true" />{statusOf(item)}</span>;
}

function Featured({ item, dir, reduce, awardsHref }: { item: Recognition; dir: number; reduce: boolean; awardsHref: string }) {
  const tilt = tiltHandlers(reduce);
  const verified = item.status === "verified";
  return (
    // The swap animation lives on the wrapper; the tilt lives on the card, so neither overrides the other.
    <motion.div className="rh-feature-anim" initial={reduce ? false : { opacity: 0, x: dir * 48, rotateY: dir * -10, scale: 0.96 }} animate={{ opacity: 1, x: 0, rotateY: 0, scale: 1 }}
      exit={reduce ? undefined : { opacity: 0, x: dir * -48, rotateY: dir * 10, scale: 0.96 }} transition={{ duration: 0.5, ease: EASE }}>
    <article className={`rh-feature ${verified ? "is-verified" : "is-tracked"}`} aria-roledescription="slide"
      onPointerMove={tilt.onPointerMove} onPointerLeave={tilt.onPointerLeave}>
      <span className="rh-sheen" aria-hidden="true" />
      <div className="rh-feature-top"><Pill item={item} /><span className="rh-flag">Flagship</span></div>
      <div className="rh-medal"><Medallion tone={verified ? "gold" : "silver"} size={132}>{item.mark}</Medallion></div>
      <div className="rh-feature-body">
        <p className="rh-plat">{item.platform}</p>
        <h3>{item.title}</h3>
        <p className="rh-cat">{item.category}{verified && item.year ? ` · ${item.year}` : ""}</p>
        <p className="rh-desc">{item.description}</p>
      </div>
      <div className="rh-feature-links">
        <Link className="rh-inspect" href={`${awardsHref}${anchorOf(item)}`}>{inspectLabel(item)}<ArrowUpRight aria-hidden /></Link>
        {verified && item.proofUrl
          ? <a className="rh-proof" href={item.proofUrl} target="_blank" rel="noopener noreferrer">Verify on {item.platform}<ArrowUpRight aria-hidden /><span className="sr-only"> (opens in a new tab)</span></a>
          : <p className="rh-note">{verified ? "Proof link coming soon." : "Not an award. No rating is shown until one is verified."}</p>}
      </div>
    </article>
    </motion.div>
  );
}

/** A supporting card: the whole card brings it into the flagship slot; its "Inspect" link opens the awards page. */
function Secondary({ item, onShow, reduce, awardsHref }: { item: Recognition; onShow: () => void; reduce: boolean; awardsHref: string }) {
  const tilt = tiltHandlers(reduce, 5, 6);
  const verified = item.status === "verified";
  return (
    <article className={`rh-second ${verified ? "is-verified" : "is-tracked"}`} onPointerMove={tilt.onPointerMove} onPointerLeave={tilt.onPointerLeave}>
      <span className="rh-sheen" aria-hidden="true" />
      <button type="button" className="rh-second-hit" onClick={onShow} aria-label={`Show ${item.platform}, ${statusOf(item)}, as the flagship card`} />
      <div className="rh-second-medal"><Medallion tone={verified ? "gold" : "silver"} size={56}>{item.mark}</Medallion></div>
      <div className="rh-second-body">
        <div className="rh-second-meta"><Pill item={item} /></div>
        <p className="rh-plat">{item.platform}</p>
        <h4>{item.title}</h4>
        <Link className="rh-inspect is-sm" href={`${awardsHref}${anchorOf(item)}`}>{inspectLabel(item)}<ArrowUpRight aria-hidden /></Link>
      </div>
    </article>
  );
}

/**
 * Home-page recognition podium, directly under the hero: editorial copy, one flagship card and two supporting
 * cards. Mobile stacks everything in one column; tablet puts the flagship across two columns with the two
 * supporting cards side by side below it; desktop uses a 12-column podium (copy 4, cards 8, the supporting
 * cards stacked beside the flagship). Arrows, dots or a supporting card change the flagship; nothing rotates
 * on its own.
 */
export function RecognitionSection({ awardsHref = "/about/awards" }: { awardsHref?: string }) {
  const reduce = !!useReducedMotion();
  const [active, setActive] = useState(0);
  const [dir, setDir] = useState(1);
  const n = ITEMS.length;

  const go = useCallback((to: number, d?: number) => {
    setDir(d ?? (to >= active ? 1 : -1));
    setActive(((to % n) + n) % n);
  }, [active, n]);

  const side = [1, 2].map((k) => ITEMS[(active + k) % n]).filter((r, i, a) => n > i + 1 && a.findIndex((x) => x.id === r.id) === i);
  const stats: [string, string][] = [[String(verifiedAwards.length), "Verified awards"], [String(platforms.length), "Review platforms tracked"], [String(recognitionThemes.length), "Categories we are working towards"]];

  return (
    <MotionConfig reducedMotion="user">
      <section className="rc-page rh-sec" aria-labelledby="rh-h" data-no-typing="">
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

          <div className="rh-stage" role="group" aria-roledescription="carousel" aria-label="Recognition and review platforms">
            <div className="rh-featwrap" aria-live="polite">
              <AnimatePresence mode="wait" initial={false} custom={dir}><Featured key={ITEMS[active].id} item={ITEMS[active]} dir={dir} reduce={reduce} awardsHref={awardsHref} /></AnimatePresence>
            </div>
            {side.length > 0 && (
              <div className="rh-side">
                {side.map((r) => <Secondary key={r.id} item={r} reduce={reduce} awardsHref={awardsHref} onShow={() => go(ITEMS.findIndex((x) => x.id === r.id), 1)} />)}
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
