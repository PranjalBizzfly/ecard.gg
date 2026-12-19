import { CAMPAIGNS, type Campaign } from "@/content/campaigns";
import { DEMO } from "@/content/demo";
import { addDays, wallTime, zonedToUtc } from "./tz";

export type DealStatus = "live" | "upcoming" | "expired";
export type DatedDeal = Campaign & { status: "live" | "upcoming" };

/** Every deal page in one list. */
export const ALL_DEALS = "/pricing#deals";

/** Today as YYYY-MM-DD in the business time zone, wherever the visitor is. Such dates compare correctly as plain text. */
export const businessDay = (now = new Date()) => wallTime(now, DEMO.timeZone).date;

/** Both dates are inclusive. */
export function dealStatus(d: Pick<Campaign, "startDate" | "endDate">, today: string): DealStatus {
  if (d.endDate < today) return "expired";
  return d.startDate <= today ? "live" : "upcoming";
}

/** Every live deal, then the next `upcoming` ones, each in date order. Expired deals are dropped; may be empty. */
export function currentDeals(today: string, all: Campaign[] = CAMPAIGNS, upcoming = 3): DatedDeal[] {
  const sorted = [...all].sort((a, b) => a.startDate.localeCompare(b.startDate) || a.endDate.localeCompare(b.endDate));
  const pick = (status: DatedDeal["status"]) => sorted.filter((d) => dealStatus(d, today) === status).map((d) => ({ ...d, status }));
  return [...pick("live"), ...pick("upcoming").slice(0, upcoming)];
}

/** Published offers that are live now (popup and countdown). Call in the browser only. */
export function activeCampaigns(now = new Date(), all: Campaign[] = CAMPAIGNS): Campaign[] {
  const today = businessDay(now);
  return all.filter((c) => c.published && dealStatus(c, today) === "live");
}
/** The instant the campaign ends: midnight after its last day. */
export const campaignEnd = (c: Campaign) => zonedToUtc(addDays(c.endDate, 1), "00:00", DEMO.timeZone);

const day = (d: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${d}T00:00:00Z`));
export const validity = (c: Campaign) => `${day(c.startDate)} to ${day(c.endDate)} (${DEMO.zoneAbbr})`;
export const OPEN_OFFERS = "offers:toggle";
