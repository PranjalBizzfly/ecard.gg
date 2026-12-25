/**
 * Deals & Offers: the one file to edit. Everything that shows an offer reads this list:
 * the footer Deals column, the Offers popup, the Deals & Offers section on /pricing, the
 * Deals & Offers hub (/pricing/deals_and_offers) and every offer page
 * (/pricing/deals_and_offers/<slug>).
 *
 * - Status is worked out from the dates, never typed in, so it cannot go stale: "live" inside
 *   startDate..endDate (both inclusive, business time zone), "upcoming" before, gone after.
 * - `published: true` lets a live offer be announced in the popup and countdown. The owner confirms
 *   dates and wording first.
 * - No campaign discount, coupon code or lifetime plan is published by eCard. Every perk below is a
 *   verified saving (Free plan, 14-day trial, yearly billing, Fair Price Guarantee). Add `discount`
 *   only once a real one is approved in writing.
 * - Slugs are lowercase snake_case and unique; each one is a page at /pricing/deals_and_offers/<slug>.
 * - Live data: Master Dashboard may update an offer here by slug (discount, code, summary); see
 *   cleanOverrides() below. Without it, these standard offers are shown as they are.
 */
import type { FAQ, IconName } from "./types";
import { SITE } from "./site";

export type OfferStatus = "live" | "upcoming";
export type OfferTheme = "christmas" | "boxing-day" | "year-end" | "new-year" | "valentines" | "easter";

/** A flip card: headline perk on the front, exact terms on the back. */
export interface OfferPerk { front: string; value: string; terms: string; billing: string; verify: string }
export interface OfferBenefit { title: string; body: string; icon: IconName }
export interface OfferStep { title: string; body: string }

export interface Offer {
  slug: string;
  title: string;
  startDate: string;
  endDate: string;
  badge: string;
  theme: OfferTheme;
  /** One line under the title on cards and in the hero. */
  summary: string;
  /** Hero value proposition. */
  headline: string;
  /** SEO title (≤ 60 characters, no " | eCard") and description (120 to 165 characters). */
  seoTitle: string;
  description: string;
  /** Approved discount text. Leave out until approved. */
  discount?: string;
  /** Approved promo code (A-Z, 0-9, dashes). Leave out until approved: cards then say "No code needed". */
  code?: string;
  published?: boolean;
  /** Open the popup by itself when the site loads (published live offers only). */
  autoOpen?: boolean;
  perks: OfferPerk[];
  benefits: OfferBenefit[];
  steps: OfferStep[];
  /** Plan ids from PLANS (src/content/site.ts) that suit this occasion, best fit first. */
  plans: string[];
  faqs: FAQ[];
  cta: { label: string; href: string };
}

/** Verified ways to save. Shared wording, so the terms say exactly the same thing on every page. */
const FREE: OfferPerk = {
  front: "Start on the Free plan", value: "₹0 a month",
  terms: "5 users, 1 GB storage and 50 scans a month. Every core feature: AI scanning, contacts, digital card and outreach.",
  billing: "No billing cycle. Free stays free; upgrade only when you need more.",
  verify: "No card or verification needed to sign up.",
};
const TRIAL: OfferPerk = {
  front: "Try Professional free", value: "14 days",
  terms: "Every new workspace gets 14 days of Professional: 100 users, 250 GB and 5,000 scans a month, webhooks included.",
  billing: "Nothing is charged during the trial. Afterwards choose a paid plan or carry on with Free.",
  verify: "No card needed. The trial starts when you create the workspace.",
};
const YEARLY: OfferPerk = {
  front: "Pay yearly, save", value: "~2 months",
  terms: "Yearly billing costs about ten months of the monthly price on Starter, Professional and Business.",
  billing: "Billed once a year. Exact yearly totals and GST are shown at checkout.",
  verify: "Cancel any time and keep access until the end of the paid period.",
};
const FAIR: OfferPerk = {
  front: "Fair Price Guarantee", value: "By country",
  terms: "Paid plans are priced for your primary country, using World Bank GDP per capita tiers.",
  billing: "The country rate applies to monthly and yearly billing once approved.",
  verify: "Applies only after your business details are verified.",
};

const START = { label: "Start Free", href: SITE.signUp };

export const OFFERS: Offer[] = [
  {
    slug: "christmas_offer", title: "Christmas Offer", startDate: "2026-12-14", endDate: "2026-12-26",
    badge: "Holiday Season", theme: "christmas", published: true, autoOpen: true,
    summary: "Christmas parties and client lunches leave a pile of cards. Scan them on the Free plan or the 14-day Professional trial.",
    headline: "Every card from the holiday parties, saved before the new year.",
    seoTitle: "Christmas Offer: Free Plan And 14-Day Pro Trial",
    description: "Scan the cards from Christmas parties and client lunches with eCard: start on the ₹0 Free plan or a 14-day Professional trial with no card needed.",
    perks: [FREE, TRIAL, YEARLY, FAIR],
    benefits: [
      { icon: "scan", title: "Scan The Same Evening", body: "Photograph each card in your phone browser. The AI model you choose reads it and you review before saving." },
      { icon: "mic", title: "Remember The Conversation", body: "Add where you met and a voice note, so January follow-ups still sound personal." },
      { icon: "tag", title: "Tag For January", body: "Tag contacts \"follow up January\" and work through the list in one sitting after the break." },
      { icon: "qr", title: "Share Your Card By QR", body: "Guests save your details from a QR code in any browser, no app needed." },
      { icon: "send", title: "Send A Warm Note", body: "Introductions go out by email from your own mailbox or by WhatsApp." },
      { icon: "users", title: "Bring The Team", body: "Free covers 5 users; the Professional trial covers 100 while it runs." },
    ],
    steps: [
      { title: "Create A Workspace", body: "Sign up free. The 14-day Professional trial starts straight away." },
      { title: "Scan At The Party", body: "Snap each card, add a note, tag it with the event." },
      { title: "Follow Up In January", body: "Filter by tag and send one short message to each contact." },
    ],
    plans: ["free", "starter", "professional"],
    faqs: [
      { q: "Is there a Christmas discount on eCard?", a: "No discount code is published. The verified ways to save are the ₹0 Free plan, the 14-day Professional trial and yearly billing, which saves about two months." },
      { q: "Will my trial run out over the holidays?", a: "The trial lasts 14 days from when you create the workspace, so start it when you expect the most cards." },
      { q: "Do guests need an app to save my details?", a: "No. Your digital business card opens in any browser from a QR code or link." },
      { q: "Can I talk to someone before the new year?", a: "Yes. Use the enquiry form on this page or write to contact@ecard.gg; replies come on working days." },
    ],
    cta: START,
  },
  {
    slug: "boxing_day_offer", title: "Boxing Day Offer", startDate: "2026-12-26", endDate: "2026-12-26",
    badge: "One Day", theme: "boxing-day",
    summary: "A quiet day to test a card scanner properly with real cards, on the no-card Professional trial.",
    headline: "A slow office day is the best day to test a card scanner properly.",
    seoTitle: "Boxing Day Offer: Test eCard Professional Free",
    description: "Use the quiet Boxing Day to test eCard with your own cards: a 14-day Professional trial with no card, then stay on Free at ₹0 or pick a plan.",
    perks: [TRIAL, FREE, YEARLY, FAIR],
    benefits: [
      { icon: "brain", title: "Compare AI Models", body: "Try Claude, OpenAI, Gemini, DeepSeek or Grok on twenty real cards and keep the one you trust." },
      { icon: "card", title: "Design Your Digital Card", body: "Choose the details and links new contacts see first, then test the QR from another phone." },
      { icon: "mail", title: "Write Your Templates", body: "Prepare one email and one WhatsApp note per contact type before January events start." },
      { icon: "webhook", title: "Test Webhooks", body: "Professional includes webhooks, so you can try pushing contacts to your own tools." },
    ],
    steps: [
      { title: "Pick Twenty Real Cards", body: "Samples hide problems; your own cards show them." },
      { title: "Scan And Check", body: "Look at names, numbers, designations and companies." },
      { title: "Send One Follow-up", body: "Try an email from your own mailbox and a WhatsApp message." },
    ],
    plans: ["professional", "starter", "free"],
    faqs: [
      { q: "Is there a Boxing Day sale on eCard?", a: "No sale price is published. The 14-day Professional trial and the Free plan let you evaluate eCard at no cost." },
      { q: "What happens when the trial ends?", a: "Choose a paid plan or continue on Free. Nothing is charged during the trial." },
      { q: "Can I change the AI model used for scanning?", a: "Yes. Add keys for several providers and eCard rotates and fails over when one is rate-limited." },
    ],
    cta: START,
  },
  {
    slug: "year_end_offer", title: "Year-End Offer", startDate: "2026-12-27", endDate: "2026-12-31",
    badge: "Budget Planning", theme: "year-end",
    summary: "Plan next year's budget line with yearly billing, which saves about two months, or start on Free at ₹0.",
    headline: "A clear budget line for next year, before the year closes.",
    seoTitle: "Year-End Offer: Budget eCard With Yearly Billing",
    description: "Planning next year's software budget? eCard yearly billing saves about two months, Free costs ₹0, and the Fair Price Guarantee prices plans by country.",
    perks: [YEARLY, FAIR, TRIAL, FREE],
    benefits: [
      { icon: "rupee", title: "Predictable Annual Cost", body: "Monthly price times ten, roughly, with yearly billing. GST shown at checkout." },
      { icon: "file", title: "Paperwork For Finance", body: "GST details on invoices; ask through the enquiry form for anything procurement needs." },
      { icon: "chart", title: "Measure It Simply", body: "Cards scanned and follow-ups sent each month show finance whether it works." },
      { icon: "globe", title: "Priced For Your Country", body: "The Fair Price Guarantee adjusts paid plans by country once verified." },
    ],
    steps: [
      { title: "Count Cards And People", body: "Monthly scans and users decide the plan, not the calendar." },
      { title: "Confirm On The Trial", body: "Use the 14-day trial to check real usage." },
      { title: "Switch To Yearly", body: "Choose yearly billing at checkout to save about two months." },
    ],
    plans: ["starter", "professional", "business", "enterprise"],
    faqs: [
      { q: "Does eCard offer a year-end discount?", a: "No campaign discount is published. Yearly billing, which saves about two months, is the verified saving." },
      { q: "Is GST charged?", a: "GST is applied where applicable and shown at checkout." },
      { q: "How can we pay?", a: "In India by UPI, net banking, wallets, EMI or cards. International customers pay by card." },
      { q: "Can Enterprise pricing fit our budget cycle?", a: "Enterprise pricing is custom. Write to contact@ecard.gg or use the enquiry form." },
    ],
    cta: { label: "See Plans", href: "/pricing" },
  },
  {
    slug: "new_year_offer", title: "New Year Offer", startDate: "2026-12-27", endDate: "2027-01-10",
    badge: "Fresh Start", theme: "new-year",
    summary: "Turn last year's pile of cards into one searchable list in an afternoon, starting free.",
    headline: "Start the year with one clean list of everyone you met.",
    seoTitle: "New Year Offer: Clear Your Card Backlog Free",
    description: "Start the new year with a clean contact list: scan last year's visiting cards on eCard's ₹0 Free plan or a 14-day Professional trial with no card.",
    perks: [FREE, TRIAL, YEARLY, FAIR],
    benefits: [
      { icon: "layers", title: "Clear The Backlog", body: "Scan in batches from your phone browser or forward photos to the Telegram bot." },
      { icon: "tag", title: "Tag By Year And Event", body: "Filter later by where and when you met." },
      { icon: "merge", title: "Merge Duplicates", body: "Clean up the same person saved twice from two events." },
      { icon: "upload", title: "Import What You Have", body: "Bulk import and export are included on every plan." },
      { icon: "message", title: "One Warm Note", body: "Send a short New Year message by email or WhatsApp to the people worth reconnecting with." },
      { icon: "clock", title: "Keep A Weekly Habit", body: "Fifteen minutes a week stops the pile from coming back." },
    ],
    steps: [
      { title: "Gather Every Card", body: "Bags, drawers, desk trays. Count them to pick a plan." },
      { title: "Scan In Batches", body: "Under 50 fits Free; a few hundred suits the trial." },
      { title: "Send One Note", body: "Reconnect while inboxes are quiet in early January." },
    ],
    plans: ["free", "professional", "starter"],
    faqs: [
      { q: "Is there a New Year price on eCard?", a: "No special price is published. The Free plan, the 14-day trial and yearly billing are the verified ways to save." },
      { q: "How long does a large backlog take?", a: "Each card is one photo. Many people clear a few hundred cards in an afternoon." },
      { q: "Can I import contacts I already have?", a: "Yes. Bulk import and export are included on every plan." },
    ],
    cta: START,
  },
  {
    slug: "valentines_day_offer", title: "Valentine's Day Offer", startDate: "2027-02-14", endDate: "2027-02-14",
    badge: "Client Care", theme: "valentines",
    summary: "A reminder to look after the client relationships that pay the bills, starting on Free at ₹0.",
    headline: "Look after the relationships that pay the bills.",
    seoTitle: "Valentine's Day Offer: Client Care With eCard",
    description: "Use Valentine's Day to check in with clients you have not spoken to in months. eCard's Free plan is ₹0 and the Professional trial needs no card.",
    perks: [FREE, TRIAL, YEARLY, FAIR],
    benefits: [
      { icon: "search", title: "Find Who Went Quiet", body: "Search and filter contacts by tag, event and last contact." },
      { icon: "mic", title: "Recall The Context", body: "Meeting memory keeps where you met and what you discussed." },
      { icon: "send", title: "Send A Thoughtful Note", body: "Email from your own mailbox or WhatsApp, in three languages." },
      { icon: "eye", title: "See Who Opened", body: "Link tracking shows card, PDF and WhatsApp link opens." },
    ],
    steps: [
      { title: "List Ten Key Clients", body: "Pick the people you would hate to lose." },
      { title: "Check Your Notes", body: "Open each contact's meeting memory first." },
      { title: "Send One Line Each", body: "Short, personal and with no sales pitch." },
    ],
    plans: ["free", "starter", "professional"],
    faqs: [
      { q: "Is there a Valentine's Day discount?", a: "No discount is published. Use the Free plan, the 14-day trial or yearly billing to save." },
      { q: "Can I see whether a client opened my card?", a: "Yes. Link tracking shows opens of your card, PDFs and WhatsApp links." },
    ],
    cta: START,
  },
  {
    slug: "easter_offer", title: "Easter Offer", startDate: "2027-03-26", endDate: "2027-03-29",
    badge: "Spring Fairs", theme: "easter",
    summary: "Spring trade-show season: time the 14-day Professional trial to cover the fair and the follow-up week.",
    headline: "Bring home every card from the spring fairs, and reply before the break.",
    seoTitle: "Easter Offer: eCard For Spring Trade Shows",
    description: "Easter sits in a busy spring trade-show season. Time eCard's 14-day Professional trial to cover the fair and follow-ups, or start on the ₹0 Free plan.",
    perks: [TRIAL, FREE, YEARLY, FAIR],
    benefits: [
      { icon: "calendar", title: "Group Cards By Fair", body: "Events keep each show's cards together for follow-up." },
      { icon: "shield", title: "Scan-only Guest Role", body: "Temporary stand staff capture cards without seeing the rest of the workspace." },
      { icon: "smartphone", title: "No App To Install", body: "Everyone scans in their phone browser." },
      { icon: "send", title: "Reply Same Evening", body: "Your note is waiting when contacts return from the break." },
    ],
    steps: [
      { title: "Estimate Cards Per Show", body: "Staff × cards each per day × days." },
      { title: "Start The Trial A Day Early", body: "14 days covers the show and the follow-up week." },
      { title: "Agree The Follow-up", body: "Who sends what, by email or WhatsApp." },
    ],
    plans: ["professional", "starter", "business"],
    faqs: [
      { q: "Is there an Easter discount?", a: "No discount is published. Use the Free plan, the trial or yearly billing to save." },
      { q: "Can temporary stand staff scan cards?", a: "Yes. The Scan-only guest role lets helpers capture cards while the workspace stays private." },
    ],
    cta: START,
  },
];

export const DEALS_HUB_SLUG = "pricing/deals_and_offers";

/* ---------------------------------------------------------------- always on */

export type AlwaysOnKind = "free" | "trial" | "yearly" | "fair";

/** Savings that never expire: the same verified perks the dated offers use, each with its own page. */
export interface AlwaysOnOffer {
  id: AlwaysOnKind;
  title: string;
  /** Headline value, the perk's own. */
  value: string;
  summary: string;
  /** Legacy route key of its page (resolve with pathFor). */
  page: string;
}

export const ALWAYS_ON: AlwaysOnOffer[] = [
  { id: "free", title: FREE.front, value: FREE.value, summary: FREE.terms, page: "pricing/free" },
  { id: "trial", title: TRIAL.front, value: TRIAL.value, summary: TRIAL.terms, page: "pricing/free-trial" },
  { id: "yearly", title: YEARLY.front, value: YEARLY.value, summary: YEARLY.terms, page: "pricing/billing-and-payments" },
  { id: "fair", title: FAIR.front, value: FAIR.value, summary: FAIR.terms, page: "pricing/fair-price-guarantee" },
];

/* ---------------------------------------------------------------- live data */

/** What live data (Master Dashboard) may change on an offer listed above. Dates, slugs and terms stay here. */
export type OfferOverride = Pick<Offer, "slug"> & Partial<Pick<Offer, "discount" | "code" | "summary">>;

const CODE = /^[A-Z0-9][A-Z0-9-]{2,23}$/;
const line = (v: unknown, max: number): v is string => typeof v === "string" && v.trim().length > 0 && v.length <= max;

/** Keeps well-formed overrides for offers that exist; drops unknown slugs, bad codes and over-long text. */
export function cleanOverrides(list: unknown, all: Offer[] = OFFERS): OfferOverride[] {
  if (!Array.isArray(list)) return [];
  const slugs = new Set(all.map((o) => o.slug));
  return list.flatMap((x): OfferOverride[] => {
    if (!x || typeof x !== "object") return [];
    const { slug, discount, code, summary } = x as Record<string, unknown>;
    if (typeof slug !== "string" || !slugs.has(slug)) return [];
    const o: OfferOverride = { slug };
    if (line(discount, 40)) o.discount = discount.trim();
    if (typeof code === "string" && CODE.test(code.trim().toUpperCase())) o.code = code.trim().toUpperCase();
    if (line(summary, 200)) o.summary = summary.trim();
    return Object.keys(o).length > 1 ? [o] : [];
  });
}

/** The offers with live overrides applied. */
export function applyOverrides(all: Offer[], overrides: OfferOverride[]): Offer[] {
  if (!overrides.length) return all;
  const by = new Map(overrides.map((o) => [o.slug, o]));
  return all.map((o) => (by.has(o.slug) ? { ...o, ...by.get(o.slug) } : o));
}
