"use client";

import { useMemo } from "react";
import { OFFERS, applyOverrides, cleanOverrides, type Offer } from "@/content/offers";
import { useSiteContent } from "./md";

/**
 * Offers with live updates from Master Dashboard (`offers`, by slug) applied in the browser.
 * `live` is false when none apply, and the standard offers from src/content/offers.ts are shown.
 */
export function useLiveOffers(): { offers: Offer[]; live: boolean } {
  const c = useSiteContent();
  return useMemo(() => {
    const o = cleanOverrides(c.offers);
    return { offers: applyOverrides(OFFERS, o), live: o.length > 0 };
  }, [c.offers]);
}
