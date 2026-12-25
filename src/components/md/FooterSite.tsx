"use client";

import Link from "next/link";
import { useSyncExternalStore, type ReactNode } from "react";
import { Mail } from "lucide-react";
import { SocialIcon } from "../FooterIcons";
import { ALL_DEALS, currentDeals, offerPath } from "@/lib/offers";
import { BUILD_DAY, useBusinessDay } from "@/lib/use-business-day";
import { useIsClient } from "@/lib/use-client";
import { isPlaceholder, useSiteContent, useSitePages, useSocials, type MdLink } from "@/lib/md";

/**
 * Footer parts that read Site content from Master Dashboard, each one
 * "Master Dashboard's value, else the built-in one". Layout and classes are the footer's own.
 */
const pick = (md: string | undefined, builtIn: string) => (md && !isPlaceholder(md) ? md : builtIn);

/**
 * Social icons. An "Email" item draws the "Email us" button (`mailto:`, Master Dashboard's support
 * address when set). `hide` drops networks even if Master Dashboard lists them (both footers hide YouTube).
 */
export function FootSocials({ items, hide = [] }: { items: { name: string; href: string }[]; hide?: string[] }) {
  const c = useSiteContent();
  const merged = useSocials(items.map((s) => ({ network: s.name.toLowerCase(), label: s.name, url: s.href }))).filter((s) => !hide.includes(s.network));
  const email = merged.some((s) => s.network === "email");
  return (
    <ul className="foot-social" aria-label={email ? "Follow or email eCard" : "Follow eCard"}>
      {merged.map((s) => {
        if (s.network === "email") {
          const e = pick(c.contact?.sales_email ?? c.contact?.support_email, s.url.replace(/^mailto:/, ""));
          return <li key="email" data-net="email"><a href={`mailto:${e}`} aria-label="Email us" title="Email us"><SocialIcon name="Email" /></a></li>;
        }
        const icon = s.icon ? <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={s.icon} /></svg> : <SocialIcon name={s.label} />;
        return <li key={s.network} data-net={s.network}>{s.url ? <a href={s.url} target="_blank" rel="noopener noreferrer" aria-label={`eCard on ${s.label}`}>{icon}</a> : <span role="img" aria-label={`${s.label} (profile not published yet)`}>{icon}</span>}</li>;
      })}
    </ul>
  );
}

/** Support email link. `pill` draws the compact "Email us" card used by the landing footer. */
export function FootEmail({ email, pill = false }: { email: string; pill?: boolean }) {
  const c = useSiteContent();
  const e = pick(c.contact?.sales_email ?? c.contact?.support_email, email);
  if (pill) return <a href={`mailto:${e}`} className="foot-mail"><span className="foot-mail-ico"><Mail aria-hidden /></span><span><small>Email us</small><b>{e}</b></span></a>;
  return <a href={`mailto:${e}`}><Mail aria-hidden />{e}</a>;
}

/** Link to the Deals & Offers hub with the calendar status (from src/content/offers.ts), shown only in the browser so prerendered HTML never claims a stale status. */
export function FootDealsLink({ href, label }: { href: string; label: string }) {
  const deals = currentDeals(useBusinessDay());
  const client = useIsClient();
  const live = deals.filter((d) => d.status === "live").length;
  const tag = live ? `${live} Live` : deals.length ? "Upcoming" : "";
  return <Link href={href}>{label}{client && tag && <> <span className="foot-status" data-status={live ? "live" : "upcoming"}>{tag}</span></>}</Link>;
}

export function FootPoints({ points, icon }: { points: string[]; icon: ReactNode }) {
  const c = useSiteContent();
  const list = c.badges?.length ? c.badges : points;
  return <ul className="foot-points">{list.map((w) => <li key={w}>{icon}{w}</li>)}</ul>;
}

const FootLink = ({ l }: { l: MdLink }) =>
  l.url ? (l.url.startsWith("/") ? <Link href={l.url}>{l.label}</Link> : <a href={l.url} {...(l.new_tab && { target: "_blank", rel: "noopener noreferrer" })}>{l.label}</a>)
    : <span className="opacity-70">{l.label}</span>;

type Group = { title: string; links: MdLink[] };

const LinkGroup = ({ g }: { g: Group }) => (
  <nav className="foot-col" aria-label={g.title}>
    <h2>{g.title}</h2>
    <ul>{g.links.map((l) => <li key={l.label}><FootLink l={l} /></li>)}</ul>
  </nav>
);

/** Up to 2 live offers, then the next 3 upcoming, from src/content/offers.ts; each links to its own page. With none, only "See All Offers" is left. */
function DealsGroup({ title }: { title: string }) {
  const deals = currentDeals(useBusinessDay());
  // Prerendered HTML can be older than today, so it lists the deals without claiming a status.
  const client = useIsClient();
  return (
    <nav className="foot-col" aria-label={title}>
      <h2>{title}</h2>
      {deals.length > 0 && (
        <ul>
          {deals.map((d) => (
            <li key={d.slug}>
              <Link href={offerPath(d)}>{d.title}{client && <> <span className="foot-status" data-status={d.status}>{d.status === "live" ? "Live" : "Upcoming"}</span></>}</Link>
            </li>
          ))}
        </ul>
      )}
      <Link href={ALL_DEALS} className="foot-more">See All Offers</Link>
    </nav>
  );
}

/** Section 2: fixed columns of groups. Master Dashboard's list replaces them when it has one; Deals always follows the calendar. */
export function FootGroups({ columns, drawnAbove = [] }: { columns: Group[][]; drawnAbove?: string[] }) {
  const c = useSiteContent();
  // Groups the product section above already draws are not repeated here.
  const fromMd = c.groups?.filter((g) => !drawnAbove.includes(g.title));
  const list = fromMd?.length ? fromMd.map((g) => [g]) : columns;
  return (
    <div className={fromMd?.length ? "foot-lower is-flow" : "foot-lower"}>
      {list.map((col, i) => <div key={i} className="foot-lower-col">{col.map((g) => (g.title === "Deals" ? <DealsGroup key={g.title} title={g.title} /> : <LinkGroup key={g.title} g={g} />))}</div>)}
    </div>
  );
}

/** The four bottom-bar links, each updated by the Master Dashboard page with the same slug. */
export function FootLegal({ links }: { links: { slug: string; label: string; url: string }[] }) {
  const pages = useSitePages();
  const bySlug = new Map(pages.map((p) => [p.slug, p]));
  const ours = links.map((l) => {
    const p = bySlug.get(l.slug);
    return { label: l.label, url: p?.mode === "link" && p.url ? p.url : l.url, slug: l.slug };
  });
  return <>{ours.map((l) => <FootLink key={l.slug} l={l} />)}</>;
}

const noop = () => () => {};

export function FootCopyright({ text }: { text: string }) {
  const c = useSiteContent();
  // The year is read in the browser; the prerendered page uses the build year.
  const year = useSyncExternalStore(noop, () => new Date().getFullYear(), () => Number(BUILD_DAY.slice(0, 4)));
  const v = pick(c.brand?.copyright, text).replace("{year}", String(year));
  return <span>{v}{c.brand?.disclaimer && !isPlaceholder(c.brand.disclaimer) ? ` ${c.brand.disclaimer}` : ""}</span>;
}
