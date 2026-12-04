"use client";

import Link from "next/link";
import { useSyncExternalStore, type ReactNode } from "react";
import { Mail } from "lucide-react";
import { SocialIcon } from "../FooterIcons";
import { isPlaceholder, useSiteContent, useSitePages, useSocials, type MdLink } from "@/lib/md";

/**
 * Footer parts that read Site content from Master Dashboard, each one
 * "Master Dashboard's value, else the built-in one". Layout and classes are the footer's own.
 */
const pick = (md: string | undefined, builtIn: string) => (md && !isPlaceholder(md) ? md : builtIn);

export function FootAbout({ text }: { text: string }) {
  const c = useSiteContent();
  return <p className="foot-about">{pick(c.brand?.description, text)}</p>;
}

export function FootSocials({ items }: { items: { name: string; href: string }[] }) {
  const merged = useSocials(items.map((s) => ({ network: s.name.toLowerCase(), label: s.name, url: s.href })));
  return (
    <ul className="foot-social" aria-label="Follow eCard">
      {merged.map((s) => {
        const icon = s.icon ? <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={s.icon} /></svg> : <SocialIcon name={s.label} />;
        return <li key={s.network}>{s.url ? <a href={s.url} target="_blank" rel="noopener noreferrer" aria-label={`eCard on ${s.label}`}>{icon}</a> : <span aria-label={s.label}>{icon}</span>}</li>;
      })}
    </ul>
  );
}

export function FootEmail({ email }: { email: string }) {
  const c = useSiteContent();
  const e = pick(c.contact?.sales_email ?? c.contact?.support_email, email);
  return <a href={`mailto:${e}`}><Mail aria-hidden />{e}</a>;
}

export function FootPoints({ points, icon }: { points: string[]; icon: ReactNode }) {
  const c = useSiteContent();
  const list = c.badges?.length ? c.badges : points;
  return <ul className="foot-points">{list.map((w) => <li key={w}>{icon}{w}</li>)}</ul>;
}

const FootLink = ({ l }: { l: MdLink }) =>
  l.url ? (l.url.startsWith("/") ? <Link href={l.url}>{l.label}</Link> : <a href={l.url} {...(l.new_tab && { target: "_blank", rel: "noopener noreferrer" })}>{l.label}</a>)
    : <span className="opacity-70">{l.label}</span>;

/** Link columns: Master Dashboard's list when it has one, else the built-in columns. */
export function FootGroups({ groups, drawnAbove = [] }: { groups: { title: string; links: MdLink[] }[]; drawnAbove?: string[] }) {
  const c = useSiteContent();
  // Groups the product section above already draws are not repeated here.
  const fromMd = c.groups?.filter((g) => !drawnAbove.includes(g.title));
  const list = fromMd?.length ? fromMd : groups;
  return (
    <div className="foot-lower">
      {list.map((g) => (
        <nav key={g.title} className="foot-col" aria-label={g.title}>
          <h2>{g.title}</h2>
          <ul>{g.links.map((l) => <li key={l.label}><FootLink l={l} /></li>)}</ul>
        </nav>
      ))}
    </div>
  );
}

/** Our legal links, each updated by the Master Dashboard page with the same slug, then any extra pages. */
export function FootLegal({ links }: { links: { slug: string; label: string; url: string }[] }) {
  const pages = useSitePages();
  const bySlug = new Map(pages.map((p) => [p.slug, p]));
  const ours = links.map((l) => {
    const p = bySlug.get(l.slug);
    return { label: p?.title || l.label, url: p?.mode === "link" && p.url ? p.url : l.url, slug: l.slug };
  });
  const extra = pages.filter((p) => !links.some((l) => l.slug === p.slug) && p.mode !== "action")
    .map((p) => ({ label: p.title || p.slug, url: p.mode === "link" && p.url ? p.url : `/legal-centre/${p.slug}`, slug: p.slug }));
  return <>{[...ours, ...extra].map((l) => <FootLink key={l.slug} l={l} />)}</>;
}

const noop = () => () => {};
const BUILD_YEAR = 2026;

export function FootCopyright({ text }: { text: string }) {
  const c = useSiteContent();
  // The year is read in the browser; the prerendered page uses the build year.
  const year = useSyncExternalStore(noop, () => new Date().getFullYear(), () => BUILD_YEAR);
  const v = pick(c.brand?.copyright, text).replace("{year}", String(year));
  return <span>{v}{c.brand?.disclaimer && !isPlaceholder(c.brand.disclaimer) ? ` ${c.brand.disclaimer}` : ""}</span>;
}
