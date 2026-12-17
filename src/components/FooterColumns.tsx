import Link from "next/link";
import type { ReactNode } from "react";

export type FooterGroup = { title: string; key: string; items: [string, string][]; all?: boolean };

const MAX = 8;

const shownItems = (g: FooterGroup) => (g.all || g.items.length <= MAX + 1 ? g.items : g.items.slice(0, MAX));

/** One link group: heading, left-aligned links and, for long groups, an "All …" link. */
function GroupList({ g, spanAll = false }: { g: FooterGroup; spanAll?: boolean }) {
  const all = shownItems(g);
  const full = `All ${g.title}`;
  return (
    <nav className={spanAll ? "foot-col span-all" : "foot-col"} aria-label={g.title} data-fgroup>
      <h2>{g.title}</h2>
      <ul>{all.map(([slug, title]) => <li key={slug}><Link href={`/${slug}`}>{title}</Link></li>)}</ul>
      {all.length < g.items.length && <Link href={`/explore-all-pages#${g.key}`} className="foot-more" title={full} aria-label={full}>{full}</Link>}
    </nav>
  );
}

/**
 * Footer link area, aligned like the reference footer: brand column, a grid of link groups in even rows
 * (every heading in a row starts on the same line; groups are never split), and the CTA column.
 * A lone group left over in the last row spans the full row.
 */
export function FooterColumns({ brandTop, ctaTop, brand, flow, cta }: {
  brandTop: ReactNode; ctaTop: ReactNode; brand: FooterGroup[]; flow: FooterGroup[]; cta: FooterGroup[];
}) {
  const lone = flow.length % 4 === 1 ? flow.length - 1 : -1;
  return (
    <div className="foot-main">
      <aside className="foot-brand" aria-label="About eCard">
        <div data-brand-top>{brandTop}</div>
        {brand.map((g) => <GroupList key={g.title} g={g} />)}
      </aside>
      <div className="foot-flow grid4">
        {flow.map((g, i) => <GroupList key={g.title} g={g} spanAll={i === lone} />)}
      </div>
      <div className="foot-cta">
        <div data-cta-top>{ctaTop}</div>
        {cta.map((g) => <GroupList key={g.title} g={g} />)}
      </div>
    </div>
  );
}
