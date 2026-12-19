"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, CalendarDays, Gift, Snowflake, Sparkles, Tag, X } from "lucide-react";
import { DEMO } from "@/content/demo";
import { OPEN_OFFERS, activeCampaigns, validity } from "@/lib/offers";
import { useIsClient } from "@/lib/use-client";

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Bottom-left Offers button and its popup (auto-opens on every visit to the site when a live campaign asks for it). */
export function OffersWidget() {
  const client = useIsClient();
  const dialog = useRef<HTMLDialogElement>(null);
  const fab = useRef<HTMLButtonElement>(null);
  const closing = useRef(false);
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const offers = client ? activeCampaigns() : [];

  const show = useCallback(() => {
    const d = dialog.current;
    if (!d || d.open) return;
    d.showModal();
    setOpen(true);
  }, []);
  const finish = useCallback(() => {
    closing.current = false;
    dialog.current?.getAnimations({ subtree: true }).forEach((a) => a.cancel());
    dialog.current?.close();
    setOpen(false);
  }, []);
  /** Shrinks into the Offers circle, which then bounces; a plain fade with reduced motion. */
  const dismiss = useCallback(() => {
    const d = dialog.current, b = fab.current, box = d?.firstElementChild as HTMLElement | null;
    if (closing.current) return;
    if (!d?.open || !box || !b) return finish();
    closing.current = true;
    const calm = reducedMotion();
    let frames: Keyframe[] = [{ opacity: 1 }, { opacity: 0 }];
    if (!calm) {
      const from = box.getBoundingClientRect(), to = b.getBoundingClientRect();
      const x = to.x + to.width / 2 - (from.x + from.width / 2), y = to.y + to.height / 2 - (from.y + from.height / 2);
      frames = [{ transform: "none", opacity: 1 }, { transform: `translate(${x}px, ${y}px) scale(.06)`, opacity: 0.3 }];
    }
    box.animate(frames, { duration: calm ? 150 : 420, easing: "cubic-bezier(.5,0,.3,1)", fill: "forwards" }).onfinish = () => {
      finish();
      if (!calm) b.animate([{ scale: 1 }, { scale: 1.3 }, { scale: 0.9 }, { scale: 1.12 }, { scale: 1 }], { duration: 600 });
    };
  }, [finish]);

  const [last, setLast] = useState(pathname);
  if (last !== pathname) { setLast(pathname); setOpen(false); }
  useEffect(() => {
    if (!open && !closing.current) dialog.current?.close();
    document.documentElement.style.overflow = open ? "hidden" : "";
  }, [open]);

  useEffect(() => {
    const toggle = () => (dialog.current?.open ? dismiss() : show());
    window.addEventListener(OPEN_OFFERS, toggle);
    // Opens on each page load (not on in-site navigation, this widget stays mounted).
    let timer: ReturnType<typeof setTimeout> | undefined;
    const auto = () => {
      // Wait for the home intro to leave first.
      const intro = document.documentElement.dataset.intro;
      if (intro === "play" || intro === "exit") { timer = setTimeout(auto, 300); return; }
      // Never stacks on another popup (e.g. the /ecard intro).
      if (!document.querySelector('dialog[open], [aria-modal="true"]')) show();
    };
    if (activeCampaigns().some((c) => c.autoOpen)) timer = setTimeout(auto, 600);
    return () => { window.removeEventListener(OPEN_OFFERS, toggle); clearTimeout(timer); };
  }, [show, dismiss]);

  const count = offers.length;
  return (
    <>
      <button ref={fab} type="button" className="offers-fab" aria-label={`Offers and deals, ${count} active`} aria-haspopup="dialog" aria-expanded={open} data-tip="Offers & Deals" onClick={() => (open ? dismiss() : show())}>
        <Gift aria-hidden />
        {count > 0 && <span className="offers-count" aria-hidden>{count}</span>}
      </button>
      <dialog ref={dialog} className="offers-dialog" aria-labelledby="offers-title"
        onCancel={(e) => { e.preventDefault(); dismiss(); }}
        onClose={() => setOpen(false)}
        onMouseDown={(e) => { if (e.target === e.currentTarget) dismiss(); }}
        onClickCapture={(e) => { if ((e.target as Element).closest("a")) finish(); }}>
        <div className="offers-box">
          <div className="offers-head">
            <span className="offers-ico" aria-hidden><Tag /></span>
            <div><h2 id="offers-title">Offers &amp; Deals</h2><p>{count} active {count === 1 ? "campaign" : "campaigns"}</p></div>
            <button type="button" className="icon-btn" aria-label="Close offers" onClick={dismiss}><X aria-hidden /></button>
          </div>
          {count === 0 && <p className="offers-empty">There is no live offer right now.</p>}
          <ul>
            {offers.map((o) => (
              <li key={o.slug} className="offer" data-theme={o.theme}>
                <span className="offer-art" aria-hidden>{o.theme === "christmas" ? <><Snowflake /><Snowflake /><Snowflake /></> : <><Sparkles /><Sparkles /><Sparkles /></>}</span>
                <span className="offer-gift" aria-hidden><Gift /></span>
                {o.badge && <span className="offer-badge"><Sparkles aria-hidden />{o.badge}</span>}
                <h3>{o.title}</h3>
                <p>{o.description}</p>
                {o.discount && <p className="offer-off">{o.discount}</p>}
                <p className="offer-valid"><CalendarDays aria-hidden />Valid {validity(o)}</p>
                <Link href={`/${o.slug}`} className="offer-cta">{o.ctaLabel ?? "See Details"}<ArrowRight aria-hidden /></Link>
              </li>
            ))}
          </ul>
          <div className="offers-foot">
            <Link href="/pricing#deals" className="btn-ghost">All Deals<ArrowRight className="size-4" aria-hidden /></Link>
            <Link href={DEMO.path} className="btn-ghost">Book A Demo</Link>
          </div>
        </div>
      </dialog>
    </>
  );
}
