import { CAMPAIGNS, type Campaign } from "@/content/campaigns";
import { DEMO } from "@/content/demo";
import { addDays, wallTime, zonedToUtc } from "./tz";

/** Published campaigns whose dates include today in the business time zone. Call in the browser only. */
export function activeCampaigns(now = new Date(), all: Campaign[] = CAMPAIGNS): Campaign[] {
  const today = wallTime(now, DEMO.timeZone).date;
  return all.filter((c) => c.published && c.start <= today && today <= c.end);
}
/** The instant the campaign ends: midnight after its last day. */
export const campaignEnd = (c: Campaign) => zonedToUtc(addDays(c.end, 1), "00:00", DEMO.timeZone);

const day = (d: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${d}T00:00:00Z`));
export const validity = (c: Campaign) => `${day(c.start)} to ${day(c.end)} (${DEMO.zoneAbbr})`;
export const OPEN_OFFERS = "offers:toggle";
