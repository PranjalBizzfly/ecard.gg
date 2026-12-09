"use client";

import { useEffect, useRef } from "react";

/**
 * /ecard hero illustration: a visiting card flies into a holographic scan gate, a violet beam
 * reads the front, the card flips and the back is read, then data streams feed the panels
 * (scan status, field confidence, Google Maps address check, clean CRM contact + follow-up).
 *
 * Pure CSS 3D transforms + SVG on one shared 11s loop (styles/kit/hero-scanner.css), transform
 * and opacity only. Mouse parallax reads --mx / --my set by the hero section. The loop pauses
 * off-screen; with prefers-reduced-motion it renders the finished, fully visible state.
 * Sample data only: a made-up person and company, masked phone, example.com addresses.
 */

const CARD = {
  name: "Arjun Mehta",
  role: "Product Lead",
  company: "Northwind Studio",
  phone: "+91 98xxx xxx24",
  email: "arjun@example.com",
  address: "Bandra Kurla Complex, Mumbai",
  web: "example.com",
};

/** Deterministic QR-style pattern: 21×21 modules with the three finder squares. Decorative only. */
function qrCells(): [number, number][] {
  const n = 21, out: [number, number][] = [];
  const finder = (x: number, y: number) =>
    [[0, 0], [n - 7, 0], [0, n - 7]].some(([fx, fy]) => x >= fx && x < fx + 7 && y >= fy && y < fy + 7);
  const inFinder = (x: number, y: number) => {
    for (const [fx, fy] of [[0, 0], [n - 7, 0], [0, n - 7]]) {
      const dx = x - fx, dy = y - fy;
      if (dx >= 0 && dx < 7 && dy >= 0 && dy < 7) return dx === 0 || dy === 0 || dx === 6 || dy === 6 || (dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4);
    }
    return false;
  };
  let s = 7;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    if (finder(x, y) ? inFinder(x, y) : s % 5 < 2) out.push([x, y]);
  }
  return out;
}
const QR = qrCells();

const Ico = {
  scan: "M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2M7 12h10",
  check: "M5 12.5l4.2 4.2L19 7",
  pin: "M12 21s-7-6.2-7-11.2A7 7 0 0 1 19 9.8C19 14.8 12 21 12 21zM12 12.3a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z",
  mail: "M4 6h16v12H4zM4 7l8 6 8-6",
  chat: "M20 11.5a8 8 0 0 1-11.8 7L4 20l1.5-4.1A8 8 0 1 1 20 11.5z",
  card: "M3 6h18v12H3zM7 10h5M7 14h8M16 9.5h2",
  send: "M21 3L10 14M21 3l-7 18-4-7-7-4z",
};
const I = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>
);

function Streams({ cls, box, paths }: { cls: string; box: string; paths: string[] }) {
  const gid = `hs3-g-${cls}`;
  return (
    <svg className={`hs3-streams ${cls}`} viewBox={box} preserveAspectRatio="none">
      <defs>
        <linearGradient id={gid} x1="0" x2="1">
          <stop offset="0" stopColor="#8b5cf6" /><stop offset="1" stopColor="#c084fc" />
        </linearGradient>
      </defs>
      {paths.map((d) => (
        <g key={d} className="hs3-stream">
          <path d={d} className="hs3-stream-base" />
          <path d={d} className="hs3-stream-flow" stroke={`url(#${gid})`} />
        </g>
      ))}
    </svg>
  );
}

export function HeroScanner() {
  const ref = useRef<HTMLDivElement>(null);

  // Run the loop only while the hero is on screen.
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => { el.dataset.paused = e.isIntersecting ? "false" : "true"; }, { threshold: 0.05 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div className="hs3" ref={ref} aria-hidden="true">
      <div className="hs3-stage">
        {/* fibre-optic data streams: desktop/tablet grid 800×640, phone grid 800×1000 */}
        <Streams cls="is-d" box="0 0 800 640" paths={[
          "M452 236 C 500 236, 486 78, 566 78",
          "M452 272 C 500 272, 496 300, 548 300",
          "M452 306 C 506 306, 478 520, 566 520",
          "M262 404 C 262 430, 250 436, 250 462",
        ]} />
        <Streams cls="is-m" box="0 0 800 1000" paths={[
          "M640 190 C 640 170, 660 160, 660 136",
          "M200 610 C 200 636, 180 644, 180 670",
          "M600 610 C 600 636, 620 644, 620 670",
        ]} />

        {/* holographic scan gate */}
        <div className="hs3-gate">
          <i className="hs3-corner tl" /><i className="hs3-corner tr" /><i className="hs3-corner bl" /><i className="hs3-corner br" />
          <span className="hs3-gate-label"><span className="hs3-live" /> AI scan</span>
          <div className="hs3-beamclip"><div className="hs3-beam" /></div>
        </div>

        {/* the visiting card: front and back */}
        <div className="hs3-cardwrap">
          <div className="hs3-card">
            <div className="hs3-face hs3-front">
              <div className="hs3-brand"><span className="hs3-logo">N</span><span>{CARD.company}</span></div>
              <div className="hs3-who">
                <b className="hs3-f hs3-f1">{CARD.name}</b>
                <span className="hs3-f hs3-f2">{CARD.role}</span>
              </div>
              <div className="hs3-lines">
                <span className="hs3-f hs3-f3">{CARD.phone}</span>
                <span className="hs3-f hs3-f4">{CARD.email}</span>
              </div>
            </div>
            <div className="hs3-face hs3-back">
              <div className="hs3-back-copy">
                <span className="hs3-logo is-lg">N</span>
                <span className="hs3-f hs3-f5">{CARD.address}</span>
                <span className="hs3-f hs3-f6">{CARD.web}</span>
              </div>
              <svg className="hs3-f hs3-f7 hs3-qr" viewBox="0 0 21 21" shapeRendering="crispEdges">
                {QR.map(([x, y]) => <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" />)}
              </svg>
            </div>
          </div>
        </div>

        {/* telemetry panels */}
        <div className="hs3-panel hs3-pa">
          <span className="hs3-ico is-pulse"><I d={Ico.scan} /></span>
          <span><b>Card scanned</b><small>Front and back of the card</small></span>
        </div>

        <div className="hs3-panel hs3-pb">
          <b>Field confidence</b>
          {(["Name", "Company", "Phone", "Email"] as const).map((s, i) => (
            <span key={s} className="hs3-bar" style={{ ["--w" as string]: `${[88, 76, 82, 64][i]}%`, ["--i" as string]: i }}>
              <em>{s}</em><i><u /></i>
            </span>
          ))}
        </div>

        <div className="hs3-panel hs3-pc">
          <span className="hs3-ico is-ok"><I d={Ico.pin} /></span>
          <span><b>Address checked</b><small>Against Google Maps</small></span>
          <span className="hs3-tick"><I d={Ico.check} /></span>
        </div>

        <div className="hs3-panel hs3-pd">
          <div className="hs3-pd-head">
            <b>Clean CRM contact</b>
            <small className="hs3-tg"><I d={Ico.send} /> Telegram bot · Saved &amp; emailed</small>
          </div>
          <div className="hs3-contact">
            <span className="hs3-mono">AM</span>
            <span className="hs3-contact-txt"><b>{CARD.name} · {CARD.role}</b><small>{CARD.company} · {CARD.email}</small></span>
          </div>
          <div className="hs3-pills">
            <span className="hs3-pill" style={{ ["--i" as string]: 0 }}><I d={Ico.mail} /> Email</span>
            <span className="hs3-pill" style={{ ["--i" as string]: 1 }}><I d={Ico.chat} /> WhatsApp</span>
            <span className="hs3-pill" style={{ ["--i" as string]: 2 }}><I d={Ico.card} /> Digital Business Card</span>
          </div>
        </div>
      </div>
    </div>
  );
}
