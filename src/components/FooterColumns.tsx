"use client";

import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { flowColumns, type Segment } from "@/lib/footer-flow";

export type FooterGroup = { title: string; key: string; items: [string, string][]; all?: boolean };

const MAX = 8;
const GAP = 36; // group gap, matches header-footer.css
const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

const shownItems = (g: FooterGroup) => (g.all || g.items.length <= MAX + 1 ? g.items : g.items.slice(0, MAX));

/** One group, or the part of it that falls in a column. A continued part has no heading. */
function GroupList({ g, seg }: { g: FooterGroup; seg?: Segment }) {
  const all = shownItems(g);
  const from = seg?.from ?? 0, to = seg?.to ?? all.length;
  const head = seg?.head ?? true;
  const full = `All ${g.title}`;
  return (
    <nav className={head ? "foot-col" : "foot-col foot-cont"} aria-label={head ? g.title : `${g.title}, continued`} data-fgroup>
      {head && <h2>{g.title}</h2>}
      <ul>{all.slice(from, to).map(([slug, title]) => <li key={slug}><Link href={`/${slug}`}>{title}</Link></li>)}</ul>
      {to === all.length && all.length < g.items.length && <Link href={`/explore-all-pages#${g.key}`} className="foot-more" title={full} aria-label={full}>{full}</Link>}
    </nav>
  );
}

type Layout = { mode: "wide" | "mid"; columns: Segment[][] } | null;

export function FooterColumns({ brandTop, ctaTop, brand, flow, cta }: {
  brandTop: ReactNode; ctaTop: ReactNode; brand: FooterGroup[]; flow: FooterGroup[]; cta: FooterGroup[];
}) {
  const all = [...brand, ...flow, ...cta];
  const [layout, setLayout] = useState<Layout>(null);
  const root = useRef<HTMLDivElement>(null);
  const groups = useRef(all);
  useIsoLayoutEffect(() => { groups.current = all; });

  // Measures the default layout, then splits the groups into level columns.
  const measure = useCallback(() => {
    const el = root.current;
    if (!el || window.innerWidth < 640) return setLayout(null); // one column, groups never split
    const wide = window.innerWidth >= 1280;
    const h = (n: Element | null) => n?.getBoundingClientRect().height ?? 0;
    const nodes = new Map([...el.querySelectorAll<HTMLElement>("[data-fgroup]")].map((n) => [n.getAttribute("aria-label"), n]));
    const sizes = groups.current.map((g) => {
      const n = nodes.get(g.title);
      const links = [...(n?.querySelectorAll("li") ?? [])].map(h);
      const button = n?.querySelector(".foot-more");
      const buttonH = button ? h(button) + 12 : 0;
      return { head: h(n ?? null) - links.reduce((a, b) => a + b, 0) - buttonH, links, button: buttonH };
    });
    const base = wide
      ? [h(el.querySelector("[data-brand-top]")), 0, 0, 0, 0, h(el.querySelector("[data-cta-top]"))]
      : [0, 0];
    setLayout({ mode: wide ? "wide" : "mid", columns: flowColumns(sizes, base, GAP) });
  }, []);

  // `tick` forces a fresh measurement after the default layout has re-rendered.
  const [tick, setTick] = useState(0);
  useIsoLayoutEffect(() => { measure(); }, [tick, measure]);

  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    let width = window.innerWidth;
    const reset = () => { setLayout(null); setTick((n) => n + 1); };
    const onResize = () => {
      if (window.innerWidth === width) return; // phone address bar only changes the height
      width = window.innerWidth;
      clearTimeout(t); t = setTimeout(reset, 150);
    };
    window.addEventListener("resize", onResize);
    document.fonts?.ready.then(reset).catch(() => {});
    return () => { window.removeEventListener("resize", onResize); clearTimeout(t); };
  }, []);

  const column = (i: number) => layout!.columns[i].map((s) => <GroupList key={`${all[s.group].title}-${s.from}`} g={all[s.group]} seg={s} />);
  const list = (g: FooterGroup[]) => g.map((x) => <GroupList key={x.title} g={x} />);
  const wide = layout?.mode === "wide";

  return (
    <div className={`foot-main${layout ? ` is-${layout.mode}` : ""}`} ref={root}>
      <aside className="foot-brand" aria-label="About eCard">
        <div data-brand-top>{brandTop}</div>
        {wide ? column(0) : !layout && list(brand)}
      </aside>
      {layout?.mode === "mid" && <div className="foot-cta"><div data-cta-top>{ctaTop}</div></div>}
      <div className={wide ? "foot-flow balanced" : "foot-flow"}>
        {layout ? layout.columns.map((_, i) => i).filter((i) => !wide || (i > 0 && i < 5)).map((i) => <div key={i} className="foot-flow-col">{column(i)}</div>) : list(flow)}
      </div>
      {layout?.mode !== "mid" && (
        <div className="foot-cta">
          <div data-cta-top>{ctaTop}</div>
          {wide ? column(5) : list(cta)}
        </div>
      )}
    </div>
  );
}
