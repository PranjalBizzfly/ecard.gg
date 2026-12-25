import Link from "next/link";
import { FOOTER_SOCIAL, LANDING_FOOTER, SITE } from "@/content/site";
import { DEALS_HUB_SLUG } from "@/content/offers";
import { resolveItem } from "@/content/registry";
import { FooterBottom, LANDING_LINKS } from "../FooterBottom";
import { FootDealsLink, FootEmail, FootSocials } from "../md/FooterSite";

/** Each column's links as current URLs; labels stay the short footer labels. */
export const LANDING_FOOTER_COLUMNS = LANDING_FOOTER.columns.map((c) => ({
  title: c.title,
  links: c.links.map(([slug, label]) => ({ slug, label, href: `/${resolveItem([slug, ""])[0]}` })),
}));

/**
 * Footer of the /ecard landing page: brand column + four link columns, the payment strip
 * and the copyright bar. It carries .site-footer for the shared footer tokens (light by
 * default, html.dark) and the bottom bar styles. Drawn via <Footer variant="landing" />; the root
 * layout leaves the default footer out on these routes (LANDING_PATHS in src/components/Footer.tsx).
 */
export function LandingFooter() {
  return (
    <footer className="site-footer lp-foot" aria-label="eCard">
      <div className="lp-foot-grid">
        <div className="lp-foot-brand">
          <p className="lp-foot-tag">{LANDING_FOOTER.tagline}</p>
          <p className="lp-foot-sum">{LANDING_FOOTER.summary}</p>
          <FootEmail email={SITE.salesEmail} pill />
          <p className="foot-label">Follow Us</p>
          <FootSocials items={FOOTER_SOCIAL} hide={["youtube"]} />
        </div>
        {LANDING_FOOTER_COLUMNS.map((c) => (
          <nav key={c.title} className="lp-foot-col" aria-label={c.title}>
            <h2>{c.title}</h2>
            <ul>
              {c.links.map((l) => (
                <li key={l.slug}>
                  {l.slug === DEALS_HUB_SLUG ? <FootDealsLink href={l.href} label={l.label} /> : <Link href={l.href}>{l.label}</Link>}
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <FooterBottom links={LANDING_LINKS()} />
    </footer>
  );
}
