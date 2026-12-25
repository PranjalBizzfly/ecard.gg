"use client";

import { useMemo } from "react";
import { cleanBadges, cleanMetrics, type TrustData } from "@/content/trust";
import { useSiteContent } from "./md";

/**
 * The trust band's data in the browser: Master Dashboard's `metrics` / `awards` win list by list
 * when they hold valid entries; otherwise the server's list (repo config, else demo) stays.
 */
export function useTrustData(initial: TrustData): TrustData {
  const c = useSiteContent();
  return useMemo(() => {
    const metrics = cleanMetrics(c.metrics), badges = cleanBadges(c.awards);
    return {
      metrics: metrics.length ? metrics : initial.metrics,
      badges: badges.length ? badges : initial.badges,
      source: { metrics: metrics.length ? "live" : initial.source.metrics, badges: badges.length ? "live" : initial.source.badges },
    };
  }, [c.metrics, c.awards, initial]);
}
