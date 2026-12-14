/** Which country the visitor is in (for display only; it never changes what is charged). */
import { countryOfZone } from "./zones";

export type Source = "your connection" | "your time zone" | "your language setting" | "default";
const EURO = "AT BE CY DE EE ES FI FR GR HR IE IT LT LU LV MT NL PT SI SK".split(" ");

export const currencyFor = (country: string | null) =>
  country === "IN" ? "INR" : country === "AE" ? "AED" : country === "GB" ? "GBP" : country && EURO.includes(country) ? "EUR" : "USD";

export function detectCountry(edge: string | null, timeZone: string | undefined, languages: readonly string[]): { country: string | null; source: Source } {
  if (edge && /^[A-Z]{2}$/.test(edge) && edge !== "XX") return { country: edge, source: "your connection" };
  const byZone = timeZone ? countryOfZone(timeZone) : undefined;
  if (byZone) return { country: byZone, source: "your time zone" };
  for (const l of languages) {
    const region = l.split("-").slice(1).find((p) => /^[A-Z]{2}$/.test(p));
    if (region) return { country: region, source: "your language setting" };
  }
  return { country: null, source: "default" };
}

export const money = (n: number, currency: string) =>
  new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", { style: "currency", currency, maximumFractionDigits: 0 }).format(n);
