import Link from "next/link";
import { Award,CheckCircle2, ScanLine, ShieldCheck, LifeBuoy, IndianRupee } from "lucide-react";
import { FOOTER_SOCIAL, SITE } from "@/content/site";
import { FooterColumns } from "./FooterColumns";
import { FooterBottom } from "./FooterBottom";
import { FootEmail, FootGroups, FootPoints, FootSocials } from "./md/FooterSite";
import { LandingFooter } from "./landing/LandingFooter";
import { PLAN } from "@/content/plan";
import { pathFor, resolveItem } from "@/content/registry";
import type { CategoryKey } from "@/content/types";

type Group = { title: string; key: CategoryKey; items: [string, string][]; all?: boolean };

/**
 * Sitemap footer. Layout and styling mirror the reference footer (tab, brand column,
 * flowing link columns, CTA column, black bottom bar); colours and content are eCard's.
 * Groups marked `all` list every page; others show MAX links plus "All N pages".
 */
const G = {
  platform: { title: "Platform", key: "platform", items: PLAN.platform },
  scanning: { title: "AI Card Scanning", key: "scanning", items: PLAN.scanning },
  crm: { title: "Contact CRM", key: "crm", items: PLAN.crm },
  cards: { title: "Digital Cards", key: "cards", items: PLAN.cards },
  outreach: { title: "Email & WhatsApp", key: "outreach", items: PLAN.outreach },
  telegram: { title: "Telegram Bot", key: "telegram", items: PLAN.telegram },
  meetings: { title: "Meeting Memory", key: "meetings", items: PLAN.meetings },
  events: { title: "Events & Expos", key: "events", items: PLAN.events },
  analytics: { title: "Analytics", key: "analytics", items: PLAN.analytics },
  team: { title: "Team & Security", key: "team", items: PLAN.team },
  integrations: { title: "Integrations", key: "integrations", items: PLAN.integrations },
  solutions: { title: "Use Cases", key: "solutions", items: PLAN.solutions },
  pricing: { title: "Pricing", key: "pricing", items: PLAN.pricing },
  mobile: { title: "Mobile", key: "mobile", items: PLAN.mobile },
  guides: { title: "Guides", key: "resources", items: PLAN.resources },
  help: { title: "Help Center", key: "support", items: PLAN.support },
  product: { title: "Product", key: "more", items: PLAN.more },
  company: { title: "Company", key: "company", all: true, items: [["ecard", "Landing Page"], ["pricing/fair-price-guarantee", "Fair Pricing"], ...PLAN.company.filter(([s]) => s !== "" && s !== "ecard"), ["about/awards", "Awards & Recognition"]] },
  about: { title: "About", key: "aboutus", items: [["about", "About eCard"], ...PLAN.aboutus], all: true },
  offerings: { title: "Products & Solutions", key: "offerings", items: PLAN.offerings, all: true },
  customers: { title: "Customers", key: "customers", items: PLAN.customers, all: true },
  library: { title: "Resources", key: "library", items: [["resources", "Resources"], ...PLAN.library], all: true },
  partners: { title: "Partners", key: "business", items: PLAN.business.filter(([s]) => s.startsWith("partners")), all: true },
  vendors: { title: "Vendors", key: "business", items: PLAN.business.filter(([s]) => s.startsWith("vendors")), all: true },
  affiliates: { title: "Affiliates", key: "business", items: PLAN.business.filter(([s]) => s.startsWith("affiliates")), all: true },
  corporate: { title: "Corporate", key: "corporate", items: PLAN.corporate, all: true },
  trust: { title: "Trust & Security", key: "trust", items: PLAN.trust, all: true },
  legal: { title: "Legal", key: "legalhub", items: [...PLAN.legalhub, ...PLAN.legal], all: true },
  support: { title: "Support", key: "helpdesk", items: [...PLAN.helpdesk, ["ama", "Ask Me Anything"]], all: true },
  contact: { title: "Contact", key: "contacts", items: [["contact", "Contact"], ["contact-sales", "Contact Sales"], ...PLAN.contacts], all: true },
  engagement: { title: "Feedback & Reporting", key: "engagement", items: PLAN.engagement, all: true },
  customerSites: { title: "Customer Sites", key: "customerSites", items: PLAN.customerSites, all: true },
  businessSites: { title: "Business Sites", key: "businessSites", items: PLAN.businessSites, all: true },
  // "API Integration" (the integrations directory) sits after API Access; it used to be in the bottom bar.
  developerSites: { title: "Developer Sites", key: "developerSites", items: PLAN.developerSites.flatMap((i): [string, string][] => (i[0] === "developer-sites/api" ? [i, ["integrations", "API Integration"]] : [i])), all: true },
  corporateSites: { title: "Corporate Sites", key: "corporateSites", items: PLAN.corporateSites, all: true },
  reportingSites: { title: "Reporting Sites", key: "reportingSites", items: PLAN.reportingSites, all: true },
  // The footer draws this column from src/content/offers.ts (1-2 live and the next 3 upcoming); this full list feeds .md-site.json.
  deals: { title: "Deals", key: "deals", items: PLAN.deals, all: true },
} satisfies Record<string, Group>;

// Footer links use each page's current URL and its exact page title.
for (const g of Object.values(G)) g.items = g.items.map(resolveItem);
// Short footer labels for two Company links; the pages keep their own titles ("Discover eCard", "Fair Price Guarantee").
const SHORT_LABELS = new Map([[resolveItem(["ecard", ""])[0], "Landing Page"], [resolveItem(["pricing/fair-price-guarantee", ""])[0], "Fair Pricing"]]);
G.company.items = G.company.items.map(([s, t]) => [s, SHORT_LABELS.get(s) ?? t]);
// Developer Sites keeps the bottom bar's old label for the integrations directory (resolveItem renames it to the page title).
{ const api = resolveItem(["integrations", ""])[0]; G.developerSites.items = G.developerSites.items.map(([s, t]) => [s, s === api ? "API Integration" : t]); }
// Pricing column: "Fair Pricing" straight after "Pricing", so it is within the links shown before "All N pages".
{
  const fair = resolveItem(["pricing/fair-price-guarantee", ""])[0];
  const rest = G.pricing.items.filter(([s]) => s !== fair);
  const at = rest.findIndex(([s]) => s === resolveItem(["pricing", ""])[0]) + 1;
  G.pricing.items = [...rest.slice(0, at), [fair, "Fair Pricing"], ...rest.slice(at)];
}

// Above the divider: the product pages we built (balanced columns).
// Below it: company, corporate and site groups in their own five-column grid.
// Fixed placement so every column ends on the same line on wide screens:
// brand = 2 groups, middle = 3 rows of 4 + Company across the full width,
// CTA = 2 groups + the short Mobile group.
const BRAND_COL: Group[] = [G.events, G.product];
const FLOW: Group[] = [
  G.platform, G.scanning, G.crm, G.cards,
  G.outreach, G.telegram, G.analytics, G.team,
  G.integrations, G.solutions, G.guides, G.pricing,
  G.company,
];
const CTA_COL: Group[] = [G.meetings, G.help, G.mobile];
// Section 2: fixed columns from the shared header/footer standard. "Business" is eCard's
// Partners, Vendors and Affiliates groups; Reporting Sites is an extra and goes last.
const LOWER_COLUMNS: Group[][] = [
  [G.about, G.offerings, G.customers, G.library],
  [G.partners, G.vendors, G.affiliates, G.corporate, G.trust],
  [G.engagement, G.support, G.contact, G.legal],
  [G.customerSites, G.businessSites, G.developerSites],
  [G.corporateSites, G.deals, G.reportingSites],
];
const LOWER: Group[] = LOWER_COLUMNS.flat();

/** Puts a group's links in the standard order; links the standard doesn't list stay at the end. */
function inOrder(g: Group, slugs: string[]) {
  const rank = (s: string) => { const i = slugs.map((x) => resolveItem([x, ""])[0]).indexOf(s); return i < 0 ? slugs.length : i; };
  g.items = [...g.items].sort((a, b) => rank(a[0]) - rank(b[0]));
}
inOrder(G.contact, ["contact", "contact/sales", "contact/media", "contact/partners", "contact/locations"]);
inOrder(G.legal, ["legal", "legal/terms-of-service", "legal/privacy-policy", "legal/cookie-policy", "legal/accessibility", "legal/notices", "legal/disclaimer", "legal/licenses", "legal/data-processing"]);

/** "Why eCard" points — verified product facts only. */
const WHY = [
  "Every visiting card scanned by the AI you choose",
  "Follow-ups by email and WhatsApp in three languages",
  "Remember where you met and who introduced you",
  "Works in any phone browser, no app to install",
];

const FEATURED = [
  { icon: ScanLine, label: "AI Card Scanning", body: "Your model, reviewed before saving", href: "/product/ai-card-scanning", tag: "Scan" },
  { icon: ShieldCheck, label: "Trust Centre", body: "2FA, audit log, encrypted keys", href: "/trust-centre", tag: "Secure" },
  { icon: LifeBuoy, label: "Help Centre", body: "Guides and answers", href: "/support/help-centre", tag: "Support" },
  { icon: IndianRupee, label: "Pricing", body: "Free plan · 14-day trial", href: "/pricing", tag: "Plans" },
];

/** Routes that draw the landing footer themselves (inside the page), so the layout leaves the default one out. */
export const LANDING_PATHS = [`/${resolveItem(["ecard", ""])[0]}`];

export type FooterVariant = "default" | "landing";

/**
 * The site footer. `variant="default"` (every page, from the root layout) is the sitemap footer;
 * `variant="landing"` is the /ecard landing footer (src/components/landing/LandingFooter.tsx).
 */
export function Footer({ variant = "default" }: { variant?: FooterVariant }) {
  if (variant === "landing") return <LandingFooter />;
  return <DefaultFooter />;
}

function DefaultFooter() {
  const brandTop = (
    <>
          <Link href={pathFor("about/awards")} className="fx-recog">
            <span className="fx-recog-ico" aria-hidden><Award size={20} strokeWidth={2.2} /></span>
            <span className="fx-recog-txt"><small>Recognition</small><b>View Our Recognition</b></span>
          </Link>
          <p className="foot-label">Follow Us</p>
          <FootSocials items={FOOTER_SOCIAL} hide={["youtube"]} />
          <ul className="foot-feats">
            {FEATURED.map((f) => (
              <li key={f.href}>
                <Link href={f.href} className="fcard">
                  <span className="fi"><f.icon aria-hidden /></span>
                  <span className="min-w-0 flex-1">
                    <b className="block text-[.88rem] font-semibold leading-snug text-[var(--ft-strong)]">{f.label}</b>
                    <small className="block text-[.76rem] leading-snug text-[var(--ft-mute)]">{f.body}</small>
                  </span>
                  <span className="ftag">{f.tag}</span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="foot-contact">
            <FootEmail email={SITE.salesEmail} />
          </div>
    </>
  );

  const ctaTop = (
    <div className="foot-col">
      <h2>Why eCard</h2>
      <FootPoints points={WHY} icon={<CheckCircle2 aria-hidden />} />
    </div>
  );

  return (
    <footer className="site-footer">
      <div className="foot-tab"><span>Works in any phone browser, no app to install</span></div>

      {/* Three columns as on the reference; groups are height-balanced on wide screens. */}
      <FooterColumns brandTop={brandTop} ctaTop={ctaTop} brand={BRAND_COL} flow={FLOW} cta={CTA_COL} />

      {/* Below the divider: company, corporate and site links */}
      <FootGroups drawnAbove={[...BRAND_COL, ...FLOW, ...CTA_COL].map((g) => g.title)} columns={LOWER_COLUMNS.map((col) => col.map((g) => ({ title: g.title, links: g.items.map(([slug, title]) => ({ label: title, url: `/${slug}` })) })))} />

      {/* Bottom bar: cards, then copyright | credit | three links (API Integration is in Developer Sites) */}
      <FooterBottom />
    </footer>
  );
}

/** Footer groups in drawn order, for scripts/gen-md-site.tsx (.md-site.json). */
export const FOOTER_UPPER = [...BRAND_COL, ...FLOW, ...CTA_COL];
export const FOOTER_LOWER = LOWER;
export const FOOTER_WHY = WHY;
