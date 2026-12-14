/**
 * Offers and deals campaigns: the one file to edit.
 *
 * Nothing shows until a campaign has `published: true` AND today (business time zone) is inside
 * its dates. The entries below are DRAFTS: the owner confirms the dates and wording, then
 * publishes. Add `discount` only once it is approved.
 */
export interface Campaign {
  id: string;
  title: string;
  description: string;
  /** Approved discount text. Leave out until approved. */
  discount?: string;
  /** Inclusive, YYYY-MM-DD, in the business time zone. */
  start: string;
  end: string;
  cta: { label: string; href: string };
  theme: "christmas" | "new-year" | "default";
  badge?: string;
  /** Open the popup by itself on the first visit of a browser session. */
  autoOpen: boolean;
  published: boolean;
}

export const CAMPAIGNS: Campaign[] = [
  { id: "christmas-2026", title: "Christmas", description: "Christmas parties and client lunches leave a pile of cards. Scan them on the Free plan or the 14-day Professional trial.", start: "2026-12-14", end: "2026-12-26", cta: { label: "See Christmas Page", href: "/deals/christmas" }, theme: "christmas", badge: "Seasonal", autoOpen: true, published: false },
  { id: "new-year-2027", title: "New Year", description: "Start the year with one clean list of everyone you met.", start: "2026-12-27", end: "2027-01-10", cta: { label: "See New Year Page", href: "/deals/new-year" }, theme: "new-year", badge: "Seasonal", autoOpen: true, published: false },
];
