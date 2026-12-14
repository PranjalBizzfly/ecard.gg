import zoneCountries from "@/content/zone-countries.json";
import { offsetLabel, zoneAbbr } from "./tz";

const MAP: Record<string, string> = zoneCountries;
/** Old names some browsers still report → current city names. */
const RENAMED: Record<string, string> = { Calcutta: "Kolkata", Saigon: "Ho Chi Minh City", Katmandu: "Kathmandu", Rangoon: "Yangon", Godthab: "Nuuk" };
const ALIAS: Record<string, string> = { "Asia/Kolkata": "Asia/Calcutta", "Asia/Ho_Chi_Minh": "Asia/Saigon", "Asia/Kathmandu": "Asia/Katmandu", "Europe/Kyiv": "Europe/Kiev", "Asia/Yangon": "Asia/Rangoon" };

export const countryOfZone = (zone: string): string | undefined => MAP[zone] ?? MAP[ALIAS[zone]];

export interface ZoneOption { zone: string; iso: string; country: string; city: string; abbr: string; offset: string; label: string; search: string }

export function zoneOption(zone: string, at: Date): ZoneOption {
  const iso = countryOfZone(zone) ?? "";
  const country = iso ? new Intl.DisplayNames(["en"], { type: "region" }).of(iso) ?? iso : "Other";
  const last = zone.split("/").pop()!.replace(/_/g, " ");
  const city = RENAMED[last] ?? last;
  const abbr = zoneAbbr(at, zone);
  const offset = offsetLabel(at, zone);
  const label = `${country} - ${city} · ${abbr ? `${abbr}, ` : ""}${offset}`;
  return { zone, iso, country, city, abbr, offset, label, search: `${country} ${city} ${abbr} ${offset} ${zone.replace(/_/g, " ")}`.toLowerCase() };
}

/** Every zone the browser supports, sorted by country then city. */
export function allZones(at: Date, extra: string[] = []): ZoneOption[] {
  const list: string[] = typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : Object.keys(MAP);
  const set = new Set(list);
  for (const z of extra) if (z && !set.has(z) && !set.has(ALIAS[z])) set.add(z);
  return [...set].map((z) => zoneOption(z, at)).sort((a, b) => a.country.localeCompare(b.country) || a.city.localeCompare(b.city));
}

export function searchZones(list: ZoneOption[], query: string): ZoneOption[] {
  const q = query.trim().toLowerCase();
  if (!q) return list;
  if (q.length === 2) {
    const byCode = list.filter((z) => z.iso.toLowerCase() === q);
    if (byCode.length) return byCode;
  }
  const norm = q.replace(/^gmt/, "utc").replace(/^([+-])/, "utc$1");
  return list.filter((z) => z.search.includes(norm));
}
