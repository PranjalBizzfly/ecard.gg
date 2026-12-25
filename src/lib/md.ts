"use client";

import { useEffect, useState } from "react";

/**
 * Master Dashboard connector (md.js) — Help button, Our Other Products and Site content.
 * md.js is loaded by the one script tag in the root layout; everything here only reads
 * what it exposes on window.__md and falls back to the site's built-in values.
 */
export interface MdLink { label: string; url?: string; new_tab?: boolean; children?: MdLink[]; primary?: boolean; plain?: boolean }
export interface MdSocial { network: string; label: string; url: string | null; icon: string }
export interface MdContent {
  header?: { topbar?: { text?: string; link?: MdLink }; nav?: MdLink[]; buttons?: MdLink[]; search_placeholder?: string; show_socials?: boolean; show_contact?: boolean };
  brand?: { name?: string; tagline?: string; description?: string; copyright?: string; disclaimer?: string; note?: string };
  contact?: { phone?: { code?: string; number?: string }; support_email?: string; sales_email?: string; address?: string; hours?: string };
  groups?: { title: string; links: MdLink[] }[];
  badges?: string[];
  /** /ecard trust band: published metrics and verified awards (shapes and checks in src/content/trust.ts). */
  metrics?: unknown[];
  awards?: unknown[];
  /** Deals & Offers: updates to offers in src/content/offers.ts, by slug (checked by cleanOverrides). */
  offers?: unknown[];
}
export interface MdPage { title?: string; mode?: "text" | "link" | "action"; html?: string; url?: string; updated?: string }
interface MdApi {
  site?: () => { content?: MdContent; pages?: { slug: string; title?: string; mode?: string; url?: string }[] } | null;
  header?: () => MdContent["header"];
  socials?: () => MdSocial[];
  socialPlacement?: () => string;
  sitePage?: (slug: string) => Promise<MdPage | null>;
  setMode?: (mode: "light" | "dark") => void;
}
declare global { interface Window { __md?: MdApi; __mdMode?: "light" | "dark" } }

const md = () => (typeof window === "undefined" ? undefined : window.__md);

function useMdSite() {
  const [site, setSite] = useState<ReturnType<NonNullable<MdApi["site"]>>>(null);
  useEffect(() => {
    const on = (e: Event) => setSite((e as CustomEvent).detail || null);
    window.addEventListener("md:site", on);
    const t = setTimeout(() => setSite(md()?.site?.() || null), 0); // md.js may have loaded first
    return () => { clearTimeout(t); window.removeEventListener("md:site", on); };
  }, []);
  return site;
}

/** Site content from Master Dashboard (Surfaces → this product → Site content). Never empty-breaking. */
export function useSiteContent(): MdContent {
  return useMdSite()?.content || {};
}

/** Extra legal pages listed in Master Dashboard (matched to ours by slug). */
export function useSitePages() {
  return useMdSite()?.pages || [];
}

/** Social links merged network by network: MD's link wins, built-in networks MD has no link for stay. */
export function useSocials(builtIn: { network: string; label: string; url: string }[]) {
  const site = useMdSite();
  const fromMd = (site && md()?.socials?.()) || [];
  const byNet = new Map(fromMd.map((s) => [s.network, s]));
  const merged = builtIn.map((b) => {
    const m = byNet.get(b.network);
    return m?.url ? { ...b, url: m.url, icon: m.icon } : { ...b, icon: m?.icon };
  });
  for (const s of fromMd) if (!builtIn.some((b) => b.network === s.network)) merged.push({ network: s.network, label: s.label, url: s.url ?? "", icon: s.icon });
  return merged;
}

/** Hides placeholder text (never shown to visitors). */
export const isPlaceholder = (v?: string) => !v || /\[Placeholder|TODO|example\.com|\+00 /i.test(v);

/** Tells Help the site's light/dark mode. */
export function mdSetMode(dark: boolean) {
  window.__mdMode = dark ? "dark" : "light";
  md()?.setMode?.(dark ? "dark" : "light");
}

/** Legal page text from Master Dashboard, or null for the site's own built-in page. */
export function useMdLegalPage(slug: string | undefined) {
  const [page, setPage] = useState<MdPage | null>(null);
  const site = useMdSite();
  useEffect(() => {
    if (!slug) return;
    let alive = true;
    md()?.sitePage?.(slug).then((p) => { if (alive) setPage(p ?? null); }).catch(() => {});
    return () => { alive = false; };
  }, [slug, site]);
  return page;
}
