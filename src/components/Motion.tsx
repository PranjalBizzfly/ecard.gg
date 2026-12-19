"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * Site-wide motion layer. Finds elements by class:
 *  - scroll reveals: each kind eases in its own way the first time it scrolls into view; stats count up.
 *    Anything already on screen when it is found just stays, so nothing blinks on load.
 *  - pointer: 3D tilt with a moving light on cards, magnetic buttons, click ripples,
 *    parallax depth on hero mockups
 * Reveals use the Web Animations API with opacity, translate, rotate and scale only: the browser runs them off
 * the main thread, they never fight a component's own transform or transitions, and they leave no markup behind.
 * Everything is skipped when the visitor prefers reduced motion.
 */
const EASE = "cubic-bezier(.22, 1, .36, 1)";
const DURATION = 750;
const STAGGER = 60;
const REVEAL: [selector: string, from: (index: number) => Keyframe][] = [
  [".ip-cards > li, .hm-uc-item, .hm-step", () => ({ translate: "0 28px" })],
  [".ip-steps > li", (i) => ({ translate: `${i % 2 ? 24 : -24}px 0` })],
  [".ip-callout, .ip-faq-box, .ip-form", () => ({ scale: 0.97 })],
  [".ip-split > *", () => ({ translate: "0 24px" })],
  [".ip-related li", () => ({ rotate: "-2deg", translate: "0 24px" })],
  [".hm-stat", () => ({ translate: "0 24px", scale: 0.96 })],
  [".prose-j > p, .prose-j > ul", () => ({ translate: "0 14px" })],
];
const BLOCKS = REVEAL.map(([sel]) => sel).join(", ");
// Headings rise on their own, unless they are part of a block above or of a section with its own animation.
REVEAL.push(["main :is(h1, h2, h3)", () => ({ translate: "0 18px" })]);
const TILT = ".ip-card, .hm-step, .hm-stat, .hm-card-hover, .pricing-card, .ip-faq-box";
const MAGNET = ".btn-primary, .btn-ghost, .hm-btn, .hm-outline, .hdr-cta, .ip-cta-btn";
const PARALLAX = ".pm, .hm-hero [data-depth]";

function countUp(el: HTMLElement) {
  const raw = el.textContent ?? "";
  const m = /^(\D*)(\d[\d,]*)(.*)$/.exec(raw);
  const node = el.firstChild;
  if (!m || !(node instanceof Text) || el.childNodes.length > 1) return;
  const [, pre, num, post] = m;
  const target = Number(num.replace(/,/g, ""));
  // "1 days" can fit on one line where "14 days" needs two: hold the final height while counting.
  el.style.minHeight = `${el.offsetHeight}px`;
  const start = performance.now();
  const dur = 1100;
  const step = (t: number) => {
    const k = Math.min(1, (t - start) / dur);
    const eased = 1 - Math.pow(1 - k, 3);
    node.data = `${pre}${Math.round(target * eased).toLocaleString("en-IN")}${post}`;
    if (k < 1) requestAnimationFrame(step);
    else el.style.minHeight = "";
  };
  requestAnimationFrame(step);
}

export function Motion() {
  const pathname = usePathname();

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const root = document.documentElement;
    root.classList.add("mo-on");

    // Scroll reveals, with a stagger among siblings.
    const pending = new Map<Element, (index: number) => Keyframe>();
    const seen = new WeakSet<Element>();
    const checked = new WeakSet<Element>();
    const io = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        const el = target as HTMLElement;
        const first = !checked.has(el); // the first report says where it was when found
        checked.add(el);
        if (!isIntersecting) continue;
        io.unobserve(el);
        el.querySelectorAll<HTMLElement>(".hm-stat-num").forEach(countUp);
        const from = pending.get(el);
        pending.delete(el);
        if (first || !from) continue;
        const index = el.parentElement ? [...el.parentElement.children].indexOf(el) : 0;
        const heading = /^H[1-3]$/.test(el.tagName);
        el.animate([{ opacity: 0, ...from(index) }, {}], { duration: DURATION, delay: heading ? 0 : Math.min(index, 5) * STAGGER, easing: EASE, fill: "backwards" });
      }
    }, { rootMargin: "0px 0px 40px 0px" }); // starts just before it is visible, so it never flashes first
    const scan = () => {
      for (const [sel, from] of REVEAL) {
        document.querySelectorAll<HTMLElement>(sel).forEach((el) => {
          if (seen.has(el)) return;
          seen.add(el);
          if (el.closest(".m-sheet, .mega, footer")) return;
          if (/^H[1-3]$/.test(el.tagName) && (el.closest(BLOCKS) || el.closest("[data-no-typing]"))) return;
          pending.set(el, from);
          io.observe(el);
        });
      }
    };
    scan();
    // New content (tabs, filters): one scan per frame at most, and only when elements were added.
    let scanRaf = 0;
    const mo = new MutationObserver((records) => {
      if (scanRaf || !records.some((r) => [...r.addedNodes].some((n) => n instanceof Element))) return;
      scanRaf = requestAnimationFrame(() => { scanRaf = 0; scan(); });
    });
    mo.observe(document.body, { childList: true, subtree: true });

    // Pointer effects (fine pointers only, so touch scrolling stays smooth).
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    let raf = 0;
    let last: PointerEvent | null = null;
    let card: HTMLElement | null = null;
    let btn: HTMLElement | null = null;
    const dropCard = () => { card?.classList.remove("mo-tilting"); card?.style.removeProperty("--rx"); card?.style.removeProperty("--ry"); card = null; };
    const dropBtn = () => { btn?.classList.remove("mo-magnet"); btn?.style.removeProperty("--bx"); btn?.style.removeProperty("--by"); btn = null; };
    const onMove = (ev: PointerEvent) => {
      last = ev;
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const e = last!;
        const t = e.target as Element | null;
        const nextCard = t?.closest<HTMLElement>(TILT) ?? null;
        const nextBtn = t?.closest<HTMLElement>(MAGNET) ?? null;
        // Measure everything first, then write, so the browser lays out at most once per frame.
        const cr = nextCard?.getBoundingClientRect();
        const br = nextBtn?.getBoundingClientRect();
        const depth = [...document.querySelectorAll<HTMLElement>(PARALLAX)].map((p) => ({ p, r: p.getBoundingClientRect() }));
        if (card !== nextCard) dropCard();
        if (btn !== nextBtn) dropBtn();
        card = nextCard;
        btn = nextBtn;
        if (card && cr) {
          const x = (e.clientX - cr.left) / cr.width, y = (e.clientY - cr.top) / cr.height;
          card.classList.add("mo-tilting");
          card.style.setProperty("--rx", `${(0.5 - y) * 6}deg`);
          card.style.setProperty("--ry", `${(x - 0.5) * 7}deg`);
          card.style.setProperty("--mx", `${x * 100}%`);
          card.style.setProperty("--my", `${y * 100}%`);
        }
        if (btn && br) {
          btn.classList.add("mo-magnet");
          btn.style.setProperty("--bx", `${(e.clientX - br.left - br.width / 2) * 0.12}px`);
          btn.style.setProperty("--by", `${(e.clientY - br.top - br.height / 2) * 0.16}px`);
        }
        for (const { p, r } of depth) {
          if (r.bottom < 0 || r.top > innerHeight) continue;
          p.style.setProperty("--px", ((e.clientX - (r.left + r.width / 2)) / innerWidth).toFixed(3));
          p.style.setProperty("--py", ((e.clientY - (r.top + r.height / 2)) / innerHeight).toFixed(3));
        }
      });
    };
    const onLeave = () => { dropCard(); dropBtn(); };
    if (fine) {
      document.addEventListener("pointermove", onMove, { passive: true });
      document.addEventListener("pointerleave", onLeave);
    }

    // Click ripple on buttons.
    const onDown = (e: PointerEvent) => {
      const b = (e.target as Element | null)?.closest<HTMLElement>(MAGNET);
      if (!b) return;
      const r = b.getBoundingClientRect();
      const s = document.createElement("span");
      s.className = "mo-ripple";
      s.style.left = `${e.clientX - r.left}px`;
      s.style.top = `${e.clientY - r.top}px`;
      b.appendChild(s);
      s.addEventListener("animationend", () => s.remove());
    };
    document.addEventListener("pointerdown", onDown);

    return () => {
      io.disconnect(); mo.disconnect(); cancelAnimationFrame(scanRaf); onLeave();
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("pointerdown", onDown);
      cancelAnimationFrame(raf);
    };
  }, [pathname]);

  return null;
}
