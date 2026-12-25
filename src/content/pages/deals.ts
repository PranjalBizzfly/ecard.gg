import type { PageDef } from "../types";
import { DEALS_HUB_SLUG, OFFERS } from "../offers";

/**
 * Registry entries for the Deals & Offers hub and every offer page. All content comes from
 * src/content/offers.ts; these entries only give the routes their titles, breadcrumbs, sitemap
 * and search entries. Both are dedicated route files under src/app/pricing/deals_and_offers.
 */
const base = { category: "deals", variant: "solution", visual: "pricing", source: "verified", custom: true } as const;

export const pages: PageDef[] = [
  {
    ...base, sections: [],
    slug: DEALS_HUB_SLUG,
    title: "Deals & Offers",
    seoTitle: "Deals & Offers: Live And Upcoming eCard Offers",
    description: "Every live and upcoming eCard offer in one place, with dates, exact terms and the verified ways to save: the Free plan, the 14-day trial and yearly billing.",
    h1: "Deals & Offers",
    eyebrow: "Pricing · Deals & Offers",
    icon: "tag",
    intro: "Live and upcoming offers, each with its dates and exact terms.",
    related: ["pricing", "pricing/free-trial", "pricing/fair-price-guarantee"],
  },
  ...OFFERS.map((o): PageDef => ({
    ...base, sections: [],
    slug: `${DEALS_HUB_SLUG}/${o.slug}`,
    title: o.title,
    seoTitle: o.seoTitle,
    description: o.description,
    h1: o.headline,
    eyebrow: `Deals & Offers · ${o.badge}`,
    icon: "tag",
    intro: o.summary,
    faqs: o.faqs,
    related: [DEALS_HUB_SLUG, "pricing", "pricing/free-trial"],
  })),
];
