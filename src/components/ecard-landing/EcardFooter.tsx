"use client";

import Image from "next/image";
import Link from "next/link";
import type { MouseEvent } from "react";
import { SITE } from "@/content/site";

/* Footer used only on /ecard. Every link points at a section on this page or an existing route.
   Social icons are intentionally absent: the site's social links are platform homepages, not eCard profiles. */

type L = { label: string; href: string };
export type FooterLinks = { awards: string; fairPrice: string; about: string; guides: string; help: string; integrations: string };

const cols = (r: FooterLinks): { title: string; links: L[] }[] => [
  { title: "Product", links: [
    { label: "Features", href: "#features" },
    { label: "How It Works", href: "#how-it-works" },
    { label: "Integrations", href: "#integrations" },
    { label: "Pricing", href: "#pricing" },
  ] },
  { title: "Company", links: [
    { label: "About eCard", href: r.about },
    { label: "Contact", href: "/contact" },
    { label: "Contact Sales", href: "/contact-sales" },
    { label: "Recognition", href: r.awards },
  ] },
  { title: "Resources", links: [
    { label: "Guides", href: r.guides },
    { label: "FAQs", href: "#faq" },
    { label: "Help Center", href: r.help },
  ] },
  { title: "Legal", links: [
    { label: "Privacy Policy", href: "/legal-centre/privacy-policy" },
    { label: "Terms Of Service", href: "/legal-centre/terms-of-service" },
    { label: "Cookie Policy", href: "/legal-centre/cookie-policy" },
    { label: "Fair Price Guarantee", href: r.fairPrice },
  ] },
];

const toSection = (e: MouseEvent<HTMLAnchorElement>, hash: string) => {
  const el = document.getElementById(hash.slice(1));
  if (!el) return;
  e.preventDefault();
  el.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  history.replaceState(null, "", hash);
};

export function EcardFooter({ links }: { links: FooterLinks }) {
  return (
    <footer className="l7f" aria-labelledby="l7f-title">
      <div className="l7f-glow" aria-hidden="true" />
      <div className="lpx-container l7f-in">
        <div className="l7f-top">
          <div className="l7f-brand">
            <a href="#top" className="l7f-logo" onClick={(e) => toSection(e, "#top")} aria-label="eCard, back to top">
              <Image src="/brand/ecard-icon.svg" alt="" width={42} height={42} />
              <span>eCard</span>
            </a>
            <p id="l7f-title" className="l7f-tagline">AI visiting-card CRM.</p>
            <p className="l7f-desc">{SITE.tagline}</p>
            <div className="l7f-actions">
              <a className="l7-btn l7-btn-primary" href={SITE.signUp}>Start Free</a>
              <a className="l7-btn l7-btn-ghost" href={SITE.signIn}>Sign In</a>
            </div>
          </div>

          <nav className="l7f-cols" aria-label="eCard footer">
            {cols(links).map((c) => (
              <div key={c.title} className="l7f-col">
                <h3>{c.title}</h3>
                <ul>
                  {c.links.map((l) => (
                    <li key={l.label}>
                      {l.href.startsWith("#") ? <a href={l.href} onClick={(e) => toSection(e, l.href)}>{l.label}</a> : <Link href={l.href}>{l.label}</Link>}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <div className="l7f-bar">
          <p>© {new Date(SITE.verifiedOn).getFullYear()} eCard. All rights reserved. Prices in INR.</p>
          <div className="l7f-bar-links">
            <Link href="/">Main Website</Link>
            <Link href="/explore-all-pages">All Pages</Link>
            <Link href={links.integrations}>App Integrations</Link>
            <a href="#top" onClick={(e) => toSection(e, "#top")}>Back To Top ↑</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
