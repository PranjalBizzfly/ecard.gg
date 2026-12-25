"use client";

import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, X } from "lucide-react";
import { SITE } from "@/content/site";
import { LANDING_LOADED, LANDING_MOTTO } from "./intro-keys";

/**
 * /ecard opening: a short brand preloader (first visit in the session only), then the Motto popup
 * (until dismissed in this session). While either is on screen, <html data-landing="busy"> tells the
 * site-wide Offers popup to wait, so the two never stack.
 */
const LOADED = LANDING_LOADED;
const MOTTO = LANDING_MOTTO;
const LOADER_MS = 1700;

const get = (k: string) => { try { return sessionStorage.getItem(k); } catch { return "1"; } };
const set = (k: string) => { try { sessionStorage.setItem(k, "1"); } catch { /* storage unavailable */ } };
const busy = (on: boolean) => { if (on) document.documentElement.dataset.landing = "busy"; else delete document.documentElement.dataset.landing; };

const WORDS = ["Scan.", "Save.", "Follow up."];

export function LandingIntro({ onExplore }: { onExplore: () => void }) {
  const reduced = useReducedMotion();
  const [loader, setLoader] = useState(false);
  const [motto, setMotto] = useState(false);
  const card = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const html = document.documentElement;
    const showLoader = html.dataset.landingLoader === "on";
    const wantMotto = !get(MOTTO);
    if (!showLoader && !wantMotto) return;
    busy(true);
    const timers: number[] = [];
    // State is set from timers, after the first paint, so hydration matches the server HTML.
    if (showLoader) {
      timers.push(window.setTimeout(() => setLoader(true), 0));
      timers.push(window.setTimeout(() => {
        set(LOADED);
        setLoader(false);
        delete html.dataset.landingLoader;
        if (wantMotto) timers.push(window.setTimeout(() => setMotto(true), 450));
        else busy(false);
      }, LOADER_MS));
    } else {
      timers.push(window.setTimeout(() => setMotto(true), 500));
    }
    return () => { timers.forEach(clearTimeout); delete html.dataset.landingLoader; busy(false); };
  }, []);

  const close = useCallback(() => { set(MOTTO); setMotto(false); busy(false); }, []);

  // Scroll lock, Escape, focus trap while the popup is open.
  useEffect(() => {
    if (!motto) return;
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
    const f = window.setTimeout(() => closeBtn.current?.focus(), 60);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); close(); return; }
      if (e.key !== "Tab" || !card.current) return;
      const items = card.current.querySelectorAll<HTMLElement>("a[href], button");
      const first = items[0], last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey);
    return () => { html.style.overflow = prev; clearTimeout(f); document.removeEventListener("keydown", onKey); };
  }, [motto, close]);

  return (
    <>
      {/* Preloader: visible from the first paint via html[data-landing-loader="on"] (CSS), animated once mounted. */}
      <div className="lp-loader" aria-hidden={!loader} data-playing={loader || undefined}>
        <div className="lp-loader-in">
          <svg className="lp-loader-card" viewBox="0 0 120 76" aria-hidden="true">
            <motion.rect x="2" y="2" width="116" height="72" rx="10" fill="none" stroke="currentColor" strokeWidth="2.5"
              initial={{ pathLength: 0 }} animate={loader ? { pathLength: 1 } : {}} transition={{ duration: 1.1, ease: "easeInOut" }} />
            <motion.path d="M16 26h44M16 40h30M16 54h52" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"
              initial={{ pathLength: 0 }} animate={loader ? { pathLength: 1 } : {}} transition={{ duration: 0.8, delay: 0.5 }} />
            <motion.rect x="80" y="20" width="24" height="24" rx="5" fill="currentColor" opacity=".25"
              initial={{ scale: 0 }} animate={loader ? { scale: 1 } : {}} transition={{ delay: 0.9, type: "spring", stiffness: 260, damping: 16 }} style={{ transformOrigin: "92px 32px" }} />
          </svg>
          <p className="lp-loader-words">
            {WORDS.map((w, i) => (
              <motion.span key={w} initial={{ opacity: 0, y: 18 }} animate={loader ? { opacity: 1, y: 0 } : {}} transition={{ delay: 0.25 + i * 0.28, type: "spring", stiffness: 300, damping: 22 }}>{w}</motion.span>
            ))}
          </p>
          <span className="lp-loader-bar"><motion.i initial={{ scaleX: 0 }} animate={loader ? { scaleX: 1 } : {}} transition={{ duration: LOADER_MS / 1000 - 0.2, ease: [0.65, 0, 0.35, 1] }} /></span>
        </div>
      </div>

      <AnimatePresence>
        {motto && (
          <motion.div className="lp-motto" role="dialog" aria-modal="true" aria-labelledby="lp-motto-h" key="motto"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}
            onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
            <motion.div ref={card} className="lp-motto-card"
              initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.82, rotateX: 18, rotateY: -12, y: 40 }}
              animate={{ opacity: 1, scale: 1, rotateX: 0, rotateY: 0, y: 0 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.92, rotateX: -10, y: 24 }}
              transition={{ type: "spring", stiffness: 170, damping: 20 }} style={{ transformPerspective: 1200 }}>
              <button ref={closeBtn} type="button" className="lp-motto-x" aria-label="Close" onClick={close}><X aria-hidden /></button>
              <div className="lp-motto-art" aria-hidden="true">
                <motion.div className="lp-motto-stack" initial={reduced ? false : { rotate: -8, y: 10 }} animate={{ rotate: 0, y: 0 }} transition={{ delay: 0.25, type: "spring", stiffness: 120, damping: 14 }}>
                  <span className="lp-motto-sheet s3" /><span className="lp-motto-sheet s2" />
                  <span className="lp-motto-sheet s1">
                    <svg viewBox="0 0 64 64" width="64" height="64">
                      <motion.path d="M32 6l20 9v14c0 13-8.5 23-20 28C20.5 52 12 42 12 29V15z" fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round"
                        initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.35, duration: 0.9 }} />
                      <motion.path d="M23 32l7 7 12-14" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"
                        initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 1.05, duration: 0.45 }} />
                    </svg>
                  </span>
                </motion.div>
              </div>
              <span className="lp-kicker">The eCard Motto</span>
              <h2 id="lp-motto-h" className="lp-motto-h">Every card you collect <em>becomes a relationship.</em></h2>
              <p className="lp-motto-p">Scan it, keep it safe, remember where you met, and follow up before the moment passes.</p>
              <div className="lp-motto-cta">
                <a href={SITE.signUp} className="lp-btn lp-btn-primary">Start Free <ArrowRight aria-hidden /></a>
                <button type="button" className="lp-btn lp-btn-ghost" onClick={() => { close(); onExplore(); }}>Explore eCard</button>
              </div>
              <p className="lp-motto-foot">50 free scans a month · No card required · <Link href="/pricing" onClick={close}>See plans</Link></p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
