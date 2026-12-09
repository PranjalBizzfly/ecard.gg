"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronUp, Gift } from "lucide-react";

/** Where "Offers" goes. There is no /offers or /deals page; the seasonal deal pages are listed together here. */
const OFFERS_HREF = "/explore-all-pages#deals";
const GAP = 12;

const behavior = (): ScrollBehavior =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";

/**
 * Fixed bottom-right stack on every page: "Offers" pill, then ↑ (top) and ↓ (bottom).
 * - Moves up out of the way of any visible fixed bar marked `data-sticky-bottom` that it would overlap.
 * - Once the footer is on screen the pill shrinks to a round icon so the stack fits the
 *   footer's right gutter (globals.css `--fab-gutter`) and never sits over footer links.
 */
export function ScrollButtons() {
  const ref = useRef<HTMLDivElement>(null);
  const [scrollable, setScrollable] = useState(false);
  const [compact, setCompact] = useState(false);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const el = ref.current;
      if (!el) return;
      const vh = window.innerHeight;
      setScrollable(document.documentElement.scrollHeight - vh > 400);

      const foot = document.querySelector("footer");
      setCompact(!!foot && foot.getBoundingClientRect().top < vh);

      // Untransformed position: horizontal box is unaffected by the lift; the bottom offset comes from CSS.
      const box = el.getBoundingClientRect();
      const base = parseFloat(getComputedStyle(el).bottom) || 0;
      let lift = 0;
      document.querySelectorAll<HTMLElement>("[data-sticky-bottom]").forEach((bar) => {
        if (bar.dataset.show === "false") return;
        const r = bar.getBoundingClientRect();
        const overlapsX = r.right > box.left && r.left < box.right;
        if (r.height && r.top < vh && r.bottom > 0 && overlapsX) lift = Math.max(lift, vh - r.top + GAP - base);
      });
      el.style.setProperty("--fab-lift", `${Math.max(0, Math.round(lift))}px`);
    };
    const queue = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    // Sticky bars show/hide on their own; re-check when their data-show changes.
    const mo = new MutationObserver(queue);
    mo.observe(document.body, { subtree: true, attributes: true, attributeFilter: ["data-show"] });
    return () => {
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
      mo.disconnect();
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  const toTop = () => window.scrollTo({ top: 0, behavior: behavior() });
  const toBottom = () => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: behavior() });

  return (
    <div ref={ref} className="fab-stack" data-compact={compact || undefined}>
      <Link href={OFFERS_HREF} className="fab-offers" aria-label="View offers" title="View offers">
        <Gift aria-hidden />
        <span className="fab-offers-txt">Offers</span>
      </Link>
      {scrollable && (
        <div className="fab-arrows">
          <button type="button" className="fab-round" onClick={toTop} aria-label="Scroll to top" title="Scroll to top">
            <ChevronUp aria-hidden />
          </button>
          <button type="button" className="fab-round" onClick={toBottom} aria-label="Scroll to bottom" title="Scroll to bottom">
            <ChevronDown aria-hidden />
          </button>
        </div>
      )}
    </div>
  );
}
