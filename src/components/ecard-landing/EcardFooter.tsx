"use client";

import Link from "next/link";
import type { MouseEvent, ReactNode } from "react";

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

/** `bottom` is the site footer's cards and copyright bar (FooterBottom), so it matches the Home page footer. */
export function EcardFooter({ links, bottom }: { links: FooterLinks; bottom: ReactNode }) {
  return (
    <footer className="l7f" aria-label="eCard page links">
      <div className="l7f-glow" aria-hidden="true" />
      <div className="lpx-container l7f-in">
        <div className="l7f-top">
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
      </div>

      {/* Same cards and copyright bar as the Home page footer; .site-footer supplies its scoped styles and colours. */}
      <div className="site-footer ek-foot-bottom">{bottom}</div>
    </footer>
  );
}
