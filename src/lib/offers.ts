import { DEALS_HUB_SLUG, OFFERS, type Offer, type OfferStatus } from "@/content/offers";
import { DEMO } from "@/content/demo";
import { addDays, wallTime, zonedToUtc } from "./tz";

export type DealStatus = OfferStatus | "expired";
export type DatedOffer = Offer & { status: OfferStatus };

/** The Deals & Offers hub inside Pricing. */
export const ALL_DEALS = `/${DEALS_HUB_SLUG}`;
/** An offer's own page. */
export const offerPath = (o: Pick<Offer, "slug">) => `${ALL_DEALS}/${o.slug}`;
export const offerBySlug = (slug: string, all: Offer[] = OFFERS) => all.find((o) => o.slug === slug);

/** Today as YYYY-MM-DD in the business time zone, wherever the visitor is. Such dates compare correctly as plain text. */
export const businessDay = (now = new Date()) => wallTime(now, DEMO.timeZone).date;

/** Both dates are inclusive. */
export function dealStatus(d: Pick<Offer, "startDate" | "endDate">, today: string): DealStatus {
  if (d.endDate < today) return "expired";
  return d.startDate <= today ? "live" : "upcoming";
}

const byDate = (a: Offer, b: Offer) => a.startDate.localeCompare(b.startDate) || a.endDate.localeCompare(b.endDate);

/** Every live offer, then every upcoming one, each in date order and each slug once. Expired offers are dropped. */
export function datedOffers(today: string, all: Offer[] = OFFERS): DatedOffer[] {
  const seen = new Set<string>();
  const out: DatedOffer[] = [];
  for (const status of ["live", "upcoming"] as const) {
    for (const o of [...all].sort(byDate)) {
      if (seen.has(o.slug) || dealStatus(o, today) !== status) continue;
      seen.add(o.slug);
      out.push({ ...o, status });
    }
  }
  return out;
}

/** The footer's short list: at most `live` live offers, then the next `upcoming` ones. May be empty. */
export function currentDeals(today: string, all: Offer[] = OFFERS, upcoming = 3, live = 2): DatedOffer[] {
  const d = datedOffers(today, all);
  return [...d.filter((o) => o.status === "live").slice(0, live), ...d.filter((o) => o.status === "upcoming").slice(0, upcoming)];
}

/** Published offers that are live now (popup and countdown). Call in the browser only. */
export function activeCampaigns(now = new Date(), all: Offer[] = OFFERS): Offer[] {
  const today = businessDay(now);
  return all.filter((c) => c.published && dealStatus(c, today) === "live");
}
/** The instant the offer ends: midnight after its last day. */
export const campaignEnd = (c: Pick<Offer, "endDate">) => zonedToUtc(addDays(c.endDate, 1), "00:00", DEMO.timeZone);
/** The instant the offer starts: midnight at the start of its first day. */
export const campaignStart = (c: Pick<Offer, "startDate">) => zonedToUtc(c.startDate, "00:00", DEMO.timeZone);

const day = (d: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${d}T00:00:00Z`));
export const validity = (c: Pick<Offer, "startDate" | "endDate">) =>
  c.startDate === c.endDate ? `${day(c.startDate)} (${DEMO.zoneAbbr})` : `${day(c.startDate)} to ${day(c.endDate)} (${DEMO.zoneAbbr})`;
export const OPEN_OFFERS = "offers:toggle";

/** The value a card highlights: an approved discount when there is one, else the lead verified saving. */
export const offerHighlight = (o: Pick<Offer, "discount" | "perks">) =>
  o.discount ? { value: o.discount, label: "Offer" } : { value: o.perks[0].value, label: o.perks[0].front };
