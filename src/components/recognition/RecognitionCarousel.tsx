"use client";

import { useEffect, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import type { Recognition } from "@/content/recognition";

const pad = (n: number) => String(n).padStart(2, "0");

/** Hero carousel of the review platforms eCard tracks. They are listings, not awards. */
export function RecognitionCarousel({ items }: { items: Recognition[] }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const n = items.length;

  // Moves on by itself every 6 seconds; stops on hover, focus and for reduced motion.
  useEffect(() => {
    if (paused || n < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setI((x) => (x + 1) % n), 6000);
    return () => clearInterval(t);
  }, [paused, n]);

  if (!n) return null;
  const go = (d: number) => setI((x) => (x + d + n) % n);
  const cur = items[i];
  const side = [1, 2].slice(0, Math.max(0, n - 1)).map((k) => ({ k, p: items[(i + k) % n] }));

  return (
    <div className="rc-car" role="group" aria-roledescription="carousel" aria-label="Review platforms we track"
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
      <div className="rc-stage">
        <article key={cur.id} className="rc-feat" aria-live="polite">
          <span className="rc-ribbon" aria-hidden="true">Tracked</span>
          <span className="rc-disc rc-disc-lg" aria-hidden="true">{cur.mark}</span>
          <p className="rc-feat-cat">{cur.category}</p>
          <h3>{cur.platform}</h3>
          <p className="rc-feat-title">{cur.title}</p>
          <span className="rc-pill rc-pill-info">Not Yet Awarded</span>
          <p className="rc-feat-desc">{cur.description}</p>
          <a className="rc-gold-btn" href="#platforms">View Recognition <ArrowRight size={16} aria-hidden="true" /></a>
        </article>
        {side.length > 0 && (
          <div className="rc-side">
            {side.map(({ k, p }) => (
              <button key={p.id} type="button" className="rc-mini" onClick={() => go(k)} aria-label={`Show ${p.platform}`}>
                <span className="rc-ribbon rc-ribbon-sm" aria-hidden="true">Tracked</span>
                <span className="rc-disc rc-disc-sm" aria-hidden="true">{p.mark}</span>
                <b>{p.platform}</b>
                <small>{p.title}</small>
                <span className="rc-pill rc-pill-info">Not Yet Awarded</span>
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="rc-car-nav">
        <button type="button" className="rc-car-btn" onClick={() => go(-1)} aria-label="Previous platform"><ChevronLeft size={16} aria-hidden="true" /></button>
        <div className="rc-dots">
          {items.map((p, k) => <button key={p.id} type="button" className={k === i ? "is-on" : undefined} onClick={() => setI(k)} aria-label={`Show ${p.platform}`} aria-current={k === i} />)}
        </div>
        <button type="button" className="rc-car-btn" onClick={() => go(1)} aria-label="Next platform"><ChevronRight size={16} aria-hidden="true" /></button>
        <span className="rc-count" aria-hidden="true"><b>{pad(i + 1)}</b> / {pad(n)}</span>
      </div>
    </div>
  );
}
