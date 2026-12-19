"use client";

import Link from "next/link";
import { useRef, useState, type PointerEvent, type ReactNode } from "react";
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from "motion/react";
import { ArrowRight, CheckCircle2, ChevronLeft, ChevronRight, ShieldCheck } from "lucide-react";
import { platforms, verifiedAwards, type Recognition } from "@/content/recognition";
import "@/styles/kit/awards-showcase.css";

/**
 * Home "Awards & Recognition" showcase, directly under the hero.
 *
 * Left: eyebrow, "Recognised For Excellence", summary, verification note, live counts and the button to the
 * awards page. Right: one featured card and two supporting cards, then the carousel controls.
 * Phones: one column. Tablets: the featured card across two columns, the supporting cards side by side.
 * Desktop: copy in 4 of 12 columns, cards in 8, the supporting cards stacked beside the featured one.
 *
 * Honesty rule (src/content/recognition.ts): only entries in `verifiedAwards` (issued, with a proof link) are
 * shown as awarded and get the "Verified" badge; other cards have no badge. The counts are computed from that data.
 * The carousel moves only when the visitor uses it (no auto-advance).
 */

const EASE = [0.22, 1, 0.36, 1] as const;
const ITEMS: Recognition[] = [...verifiedAwards, ...platforms];
const two = (n: number) => String(n).padStart(2, "0");

/** Gold monogram medallion (text only, never a trademarked logo). */
function Mark({ item, big = false }: { item: Recognition; big?: boolean }) {
  return <span aria-hidden className={`aws-mark${big ? " is-big" : ""}`}><span>{item.mark}</span></span>;
}

/** Verified awards only. Anything else renders nothing, spacing included. */
function Status({ item, className }: { item: Recognition; className: string }) {
  if (item.status !== "verified") return null;
  return <span className={className}><span className="aws-status is-ok"><ShieldCheck aria-hidden />Verified{item.year ? ` · ${item.year}` : ""}</span></span>;
}

/** Diagonal "AWARDS" corner ribbon on review-platform cards. Clipped by its own corner box, so the card keeps its 3D depth. */
function Ribbon({ item }: { item: Recognition }) {
  if (item.status === "verified") return null;
  return <span aria-hidden className="aws-ribbon"><span>Awards</span></span>;
}

/** Pointer tilt + sheen (mouse only; the CSS turns it off for touch and reduced motion). */
function Tilt({ className = "", children }: { className?: string; children: ReactNode }) {
  const el = useRef<HTMLDivElement>(null);
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const t = el.current;
    if (!t || e.pointerType !== "mouse") return;
    const r = t.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    t.style.setProperty("--rx", `${(-y * 7).toFixed(2)}deg`);
    t.style.setProperty("--ry", `${(x * 9).toFixed(2)}deg`);
    t.style.setProperty("--mx", `${((x + 0.5) * 100).toFixed(1)}%`);
    t.style.setProperty("--my", `${((y + 0.5) * 100).toFixed(1)}%`);
  };
  const leave = () => { el.current?.style.setProperty("--rx", "0deg"); el.current?.style.setProperty("--ry", "0deg"); };
  return (
    <div ref={el} onPointerMove={move} onPointerLeave={leave} className={`aws-tilt ${className}`}>
      {children}
      <span className="aws-sheen" aria-hidden />
    </div>
  );
}

export function AwardsShowcase({ awardsHref }: { awardsHref: string }) {
  const reduce = !!useReducedMotion();
  const [index, setIndex] = useState(0);
  const [dir, setDir] = useState(1);
  const n = ITEMS.length;
  if (!n) return null;

  const go = (to: number, d: number) => { setDir(d); setIndex(((to % n) + n) % n); };
  const featured = ITEMS[index];
  const side = [ITEMS[(index + 1) % n], ITEMS[(index + 2) % n]].filter((it, i, a) => it !== featured && a.indexOf(it) === i);
  const slide = reduce
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : { initial: { opacity: 0, x: 40 * dir, rotateY: -8 * dir }, animate: { opacity: 1, x: 0, rotateY: 0 }, exit: { opacity: 0, x: -40 * dir, rotateY: 8 * dir } };

  return (
    <MotionConfig reducedMotion="user">
      <section id="recognition" className="aws" aria-labelledby="aws-title" data-no-typing="">
        <div className="aws-wrap">
          <motion.div className="aws-copy" initial={reduce ? false : { opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.3 }} transition={{ duration: 0.6, ease: EASE }}>
            <p className="aws-eyebrow">Awards &amp; Recognition</p>
            <h2 id="aws-title" className="aws-h">Recognised For<br /><span className="aws-accent">Excellence</span></h2>
            <p className="aws-lede">See the awards, reviews and standards eCard is measured against, and where we stand on each, in plain view.</p>
            <p className="aws-note"><ShieldCheck aria-hidden />Only verified recognition is shown as awarded</p>
            <p className="aws-count-pill"><CheckCircle2 aria-hidden />{verifiedAwards.length} verified · {platforms.length} platforms tracked</p>
            <Link href={awardsHref} className="aws-cta">Explore All Recognition <ArrowRight aria-hidden /></Link>
          </motion.div>

          <div className="aws-stage" role="group" aria-roledescription="carousel" aria-label="Recognition and review platforms">
            <div className="aws-grid">
              {/* Outgoing and incoming slides share one grid cell, so the card never changes height mid-swap. */}
              <Tilt className="aws-featwrap">
                <AnimatePresence initial={false}>
                  <motion.article key={featured.id} {...slide} transition={{ duration: reduce ? 0.15 : 0.5, ease: EASE }}
                    aria-roledescription="slide" aria-label={`${index + 1} of ${n}: ${featured.platform}`} className="aws-card aws-feat">
                    <Ribbon item={featured} />
                    <span className="aws-z"><Mark item={featured} big /></span>
                    <p className="aws-cat">{featured.category}</p>
                    <h3 className="aws-plat">{featured.platform}</h3>
                    <p className="aws-title">{featured.title}</p>
                    <Status item={featured} className="aws-mt3" />
                    <p className="aws-desc">{featured.description}</p>
                    <div className="aws-feat-act">
                      {featured.status === "verified" && featured.proofUrl ? (
                        <a href={featured.proofUrl} target="_blank" rel="noopener noreferrer" className="aws-z aws-gold-btn">
                          Verify on {featured.platform} <ArrowRight aria-hidden /><span className="sr-only"> (opens in a new tab)</span>
                        </a>
                      ) : (
                        <Link href={`${awardsHref}#platforms`} className="aws-z aws-gold-btn">View Recognition <ArrowRight aria-hidden /></Link>
                      )}
                    </div>
                  </motion.article>
                </AnimatePresence>
              </Tilt>

              {side.map((it) => (
                <motion.button key={it.id} type="button" layout={!reduce} transition={{ duration: 0.25, ease: EASE }}
                  onClick={() => go(ITEMS.indexOf(it), 1)} aria-label={`Show ${it.platform}`} className="aws-side">
                  <Tilt className="aws-card aws-mini">
                    <Ribbon item={it} />
                    <span className="aws-z"><Mark item={it} /></span>
                    <span className="aws-mini-plat">{it.platform}</span>
                    <span className="aws-mini-title">{it.title}</span>
                    <Status item={it} className="aws-mt2" />
                  </Tilt>
                </motion.button>
              ))}
            </div>

            {n > 1 && (
              <div className="aws-ctrl">
                <button type="button" onClick={() => go(index - 1, -1)} aria-label="Previous recognition" className="aws-arrow"><ChevronLeft aria-hidden /></button>
                <div className="aws-dots" role="group" aria-label="Choose a recognition card">
                  {ITEMS.map((it, i) => (
                    <button key={it.id} type="button" aria-label={`${it.platform}, ${i + 1} of ${n}`} aria-current={i === index || undefined}
                      onClick={() => go(i, i >= index ? 1 : -1)} className={i === index ? "is-on" : undefined} />
                  ))}
                </div>
                <span className="aws-num" aria-live="polite"><b>{two(index + 1)}</b> / {two(n)}</span>
                <button type="button" onClick={() => go(index + 1, 1)} aria-label="Next recognition" className="aws-arrow"><ChevronRight aria-hidden /></button>
              </div>
            )}
          </div>
        </div>
      </section>
    </MotionConfig>
  );
}
