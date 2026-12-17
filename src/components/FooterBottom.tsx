import { CREDIT } from "@/content/site";
import { pathFor } from "@/content/registry";
import { PAYMENT_MARKS } from "./FooterIcons";
import { FootCopyright, FootLegal } from "./md/FooterSite";

// Card logos first in the standard order, then the other payment methods.
const CARD_ORDER = ["Mastercard", "Maestro", "Diners Club", "PayPal", "American Express", "Visa"];
const rankCard = (label: string) => { const i = CARD_ORDER.indexOf(label); return i < 0 ? CARD_ORDER.length : i; };
const CARDS = [...PAYMENT_MARKS].sort((a, b) => rankCard(a.label) - rankCard(b.label));

/**
 * Footer bottom bar: payment cards, then copyright | credit | four links.
 * Shared by the site footer and the /ecard landing footer so both look the same.
 * Its styles are scoped to .site-footer, so it must sit inside an element with that class.
 */
export function FooterBottom() {
  return (
    <div className="foot-bottom">
      <div className="inner fb-cards">
        <p className="foot-label">We Accept</p>
        <ul className="foot-pay" aria-label="Payment methods">
          {CARDS.map((p) => <li key={p.label}>{p.svg}</li>)}
        </ul>
      </div>
      <div className="inner fb-legal">
        <FootCopyright text="© {year} eCard. All rights reserved." />
        <span className="foot-credit">Made with <a href={CREDIT.href} target="_blank" rel="noopener noreferrer">{CREDIT.label}</a></span>
        <div className="fb-links">
          <FootLegal links={[
            { slug: "privacy", label: "Privacy Policy", url: "/legal-centre/privacy-policy" },
            { slug: "terms", label: "Terms and Conditions", url: "/legal-centre/terms-of-service" },
            { slug: "api", label: "API Integration", url: pathFor("integrations") }, // same target as HRMagix: the integrations directory
            { slug: "sitemap", label: "Sitemap", url: pathFor("site-index") },
          ]} />
        </div>
      </div>
    </div>
  );
}
