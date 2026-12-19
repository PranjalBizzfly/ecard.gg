/**
 * Deals and offers: the one file to edit. The footer, the deals section on /pricing and the Offers
 * popup all read this list.
 *
 * - Every entry is a dated occasion linked to its page. The footer and /pricing show it as "Live"
 *   inside its dates and "Upcoming" before them; it disappears after `endDate`.
 * - An entry is announced as an offer (popup and countdown) only with `published: true`. The owner
 *   confirms the dates and wording first. Add `discount` only once it is approved.
 *
 * Dates are inclusive, YYYY-MM-DD, in the business time zone. Add the next year's entries before
 * the list runs out; until then the footer falls back to its "All deals" link.
 */
export interface Campaign {
  /** Page path without the leading slash. */
  slug: string;
  title: string;
  startDate: string;
  endDate: string;
  badge?: string;
  /** The rest is for the Offers popup and the countdown on /pricing. */
  published?: boolean;
  description?: string;
  /** Approved discount text. Leave out until approved. */
  discount?: string;
  ctaLabel?: string;
  theme?: "christmas" | "new-year";
  /** Open the popup by itself when the site loads. */
  autoOpen?: boolean;
}

export const CAMPAIGNS: Campaign[] = [
  { slug: "deals/christmas", title: "Christmas", startDate: "2026-12-14", endDate: "2026-12-26", badge: "Holiday Season", published: true, description: "Christmas parties and client lunches leave a pile of cards. Scan them on the Free plan or the 14-day Professional trial.", ctaLabel: "View Christmas Page", theme: "christmas", autoOpen: true },
  { slug: "deals/boxing-day", title: "Boxing Day", startDate: "2026-12-26", endDate: "2026-12-26" },
  { slug: "deals/year-end-clearance", title: "Year-End Clearance", startDate: "2026-12-27", endDate: "2026-12-31" },
  // Draft offer: shown as a dated occasion, not announced in the popup until published.
  { slug: "deals/new-year", title: "New Year", startDate: "2026-12-27", endDate: "2027-01-10", badge: "Seasonal", published: false, description: "Start the year with one clean list of everyone you met.", ctaLabel: "See New Year Page", theme: "new-year", autoOpen: true },
  { slug: "deals/valentines-day", title: "Valentine's Day", startDate: "2027-02-14", endDate: "2027-02-14" },
  { slug: "deals/easter", title: "Easter", startDate: "2027-03-26", endDate: "2027-03-29" },
  { slug: "deals/world-productivity-day", title: "World Productivity Day", startDate: "2027-06-20", endDate: "2027-06-20" },
  { slug: "deals/halloween", title: "Halloween", startDate: "2027-10-31", endDate: "2027-10-31" },
  { slug: "deals/11-11-singles-day", title: "11.11 Singles' Day", startDate: "2027-11-11", endDate: "2027-11-11" },
  { slug: "deals/black-friday", title: "Black Friday", startDate: "2027-11-26", endDate: "2027-11-26" },
  { slug: "deals/cyber-monday", title: "Cyber Monday", startDate: "2027-11-29", endDate: "2027-11-29" },
  { slug: "deals/christmas", title: "Christmas", startDate: "2027-12-14", endDate: "2027-12-26" },
  { slug: "deals/boxing-day", title: "Boxing Day", startDate: "2027-12-26", endDate: "2027-12-26" },
  { slug: "deals/year-end-clearance", title: "Year-End Clearance", startDate: "2027-12-27", endDate: "2027-12-31" },
  { slug: "deals/new-year", title: "New Year", startDate: "2027-12-27", endDate: "2028-01-10" },
];
