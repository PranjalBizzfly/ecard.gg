/**
 * Fair Price Guarantee data (page: /pricing/fair-price-guarantee).
 *
 * DRAFT POLICY. Nothing here is approved yet:
 *  - DISCOUNTS_APPROVED stays false until the owner confirms a discount for each tier. While false, the page
 *    shows "Rate To Be Confirmed" instead of any percentage.
 *  - The GDP bands below are SUGGESTED and must be confirmed by the owner.
 *  - The eligibility rules on the page need owner and legal approval before publishing.
 *
 * GDP per capita comes from a dated World Bank snapshot (fair-price-gdp.json, built from the raw API
 * files in /data). To refresh it, download NY.GDP.PCAP.CD again and rebuild the JSON; never type figures by hand.
 */
import snapshot from "./fair-price-gdp.json";

/** Set to true only after the owner approves a discount for every tier (fill in `discount` below). */
export const DISCOUNTS_APPROVED = false;

export type TierId = "standard" | "tier-1" | "tier-2" | "tier-3" | "review";

export interface Tier {
  id: TierId;
  label: string;
  /** GDP per capita band in US$ (inclusive lower bound). null = open-ended / no data. */
  minGdp: number | null;
  maxGdp: number | null;
  /** Discount in percent. 0 = list price. undefined = not decided yet (shown as "Rate To Be Confirmed"). */
  discount?: number;
}

/** Suggested bands, for the owner to confirm. */
export const TIERS: Tier[] = [
  { id: "standard", label: "Standard", minGdp: 30000, maxGdp: null, discount: 0 },
  { id: "tier-1", label: "Tier 1", minGdp: 12000, maxGdp: 30000 },
  { id: "tier-2", label: "Tier 2", minGdp: 4000, maxGdp: 12000 },
  { id: "tier-3", label: "Tier 3", minGdp: 0, maxGdp: 4000 },
  { id: "review", label: "Individual Review", minGdp: null, maxGdp: null },
];

export const tierById = (id: TierId) => TIERS.find((t) => t.id === id)!;

export interface CountryRow {
  name: string;
  /** ISO 3166-1 alpha-2 */
  code: string;
  /** ISO 3166-1 alpha-3 (World Bank code) */
  code3: string;
  /** World Bank region */
  region: string;
  /** GDP per capita, current US$, rounded. null = no data reported. */
  gdpPerCapita: number | null;
  /** Year of the GDP figure (latest available). */
  year: number | null;
  tier: TierId;
}

const tierFor = (gdp: number | null): TierId => {
  if (gdp == null) return "review";
  if (gdp >= 30000) return "standard";
  if (gdp >= 12000) return "tier-1";
  if (gdp >= 4000) return "tier-2";
  return "tier-3";
};

export const COUNTRIES: CountryRow[] = snapshot.countries.map((c) => ({ ...c, tier: tierFor(c.gdpPerCapita) }));

export const GDP_SOURCE = {
  name: "World Bank, World Development Indicators",
  indicator: "NY.GDP.PCAP.CD (GDP per capita, current US$)",
  note: "Latest available year for each country",
  url: "https://data.worldbank.org/indicator/NY.GDP.PCAP.CD",
  fetchedAt: snapshot.fetchedAt,
  /** Most common data year in the snapshot. */
  year: (() => {
    const n = new Map<number, number>();
    for (const c of snapshot.countries) if (c.year) n.set(c.year, (n.get(c.year) ?? 0) + 1);
    return [...n].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  })(),
};

/** Text for a tier's rate. Never shows a percentage until DISCOUNTS_APPROVED is true. */
export function rateText(t: Tier): string {
  if (t.id === "review") return "Reviewed individually";
  if (t.discount === 0) return "List price";
  return DISCOUNTS_APPROVED && t.discount != null ? `${t.discount}% off` : "Rate To Be Confirmed";
}
