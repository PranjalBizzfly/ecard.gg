/**
 * Data for the /ecard "By The Numbers" and "Recognition" band: one shape for live and demo entries,
 * so the UI never changes when real data arrives.
 *
 * Where live data comes from, in order (first non-empty valid list wins, per list):
 *   1. Master Dashboard site content (`metrics` / `awards`), read in the browser by useTrustData().
 *   2. This repo's config: LIVE_METRICS below, and verifiedAwards in src/content/recognition.ts.
 * With neither, the demo lists are shown:
 *   - metrics: the published product facts (counted from src/content/site.ts, so they stay true);
 *   - badges: the review platforms eCard is working towards (recognition.ts `platforms`), shown as
 *     targets with no rating, never as awards.
 *
 * An award is only accepted with a title, year and public https proof link; a rating only with its scale.
 */
import { AI_MODELS, ROLES, WA_LANGUAGES } from "./site";
import { platforms, verifiedAwards } from "./recognition";

export interface TrustMetric {
  id: string;
  /** Counted up from 0. */
  value: number;
  /** Text right after the number, e.g. "-day". */
  suffix?: string;
  label: string;
  /** One short line under the label. */
  detail?: string;
}

export type BadgeStatus = "verified" | "target";

export interface TrustBadge {
  id: string;
  status: BadgeStatus;
  platform: string;
  /** Text monogram (no trademarked logos). */
  mark: string;
  category: string;
  /** Verified only. */
  title?: string;
  year?: number;
  rating?: { value: number; scale: number; count?: number };
  proofUrl?: string;
}

export interface TrustData {
  metrics: TrustMetric[];
  badges: TrustBadge[];
  /** Which list is live data and which is the demo fallback. */
  source: { metrics: "live" | "demo"; badges: "live" | "demo" };
}

/** Published metrics added here (or in Master Dashboard) replace the demo list. Leave empty to use it. */
export const LIVE_METRICS: TrustMetric[] = [];

/** Demo metrics: the published product facts. `integrations` is the integrations directory count. */
export const demoMetrics = (integrations: number): TrustMetric[] => [
  { id: "ai-models", value: AI_MODELS.length, label: "AI models", detail: "Claude, OpenAI, Gemini and more" },
  { id: "wa-languages", value: WA_LANGUAGES.length, label: "WhatsApp languages", detail: "English, Hindi and Marathi" },
  { id: "integrations", value: integrations, label: "Integrations", detail: "In the integrations directory" },
  { id: "free-scans", value: 50, label: "Free scans", detail: "Every month, Free plan" },
  { id: "trial", value: 14, suffix: "-day", label: "Professional trial", detail: "On the Professional plan" },
  { id: "roles", value: ROLES.length, label: "Workspace roles", detail: "Owner to scan-only guest" },
];

/** Demo badges: review platforms as targets. */
// `category` is the kind of platform ("Software Reviews"), from recognition.ts `title`.
export const DEMO_BADGES: TrustBadge[] = platforms.map((p) => ({ id: p.id, status: "target", platform: p.platform, mark: p.mark, category: p.title }));

const text = (v: unknown, max = 80): v is string => typeof v === "string" && v.trim().length > 0 && v.length <= max;

/** Keeps only well-formed metrics (finite, non-negative numbers and a label). */
export function cleanMetrics(list: unknown): TrustMetric[] {
  if (!Array.isArray(list)) return [];
  return list.flatMap((m, i): TrustMetric[] => {
    if (!m || typeof m !== "object") return [];
    const { id, value, suffix, label, detail } = m as Record<string, unknown>;
    if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || !text(label, 40)) return [];
    return [{ id: text(id) ? id : `m${i}`, value, label, ...(text(suffix, 8) && { suffix }), ...(text(detail) && { detail }) }];
  });
}

/** Latest award year accepted: the build year (next.config.ts BUILD_DAY) + 1, since Master Dashboard can add awards after a build. Not read from the clock: prerendering forbids it. */
const BUILT = Number(process.env.BUILD_DAY?.slice(0, 4));
export const MAX_AWARD_YEAR = BUILT ? BUILT + 1 : 9999;

/** Keeps only checkable awards: title, issuer, a sensible year and an https proof link. */
export function cleanBadges(list: unknown, maxYear = MAX_AWARD_YEAR): TrustBadge[] {
  if (!Array.isArray(list)) return [];
  return list.flatMap((b, i): TrustBadge[] => {
    if (!b || typeof b !== "object") return [];
    const { id, platform, mark, category, title, year, rating, proofUrl } = b as Record<string, unknown>;
    if (!text(platform, 40) || !text(title) || typeof year !== "number" || year < 2000 || year > maxYear) return [];
    if (typeof proofUrl !== "string" || !/^https:\/\/\S+$/.test(proofUrl)) return [];
    const r = rating as TrustBadge["rating"] | undefined;
    const okRating = r && typeof r.value === "number" && typeof r.scale === "number" && r.scale > 0 && r.value >= 0 && r.value <= r.scale;
    return [{
      id: text(id) ? id : `b${i}`, status: "verified", platform, title, year, proofUrl,
      mark: text(mark, 3) ? mark : platform.slice(0, 2),
      category: text(category, 40) ? category : "Award",
      ...(okRating && { rating: { value: r.value, scale: r.scale, ...(typeof r.count === "number" && { count: r.count }) } }),
    }];
  });
}

/** Live where there is any, else demo, list by list. */
export function resolveTrust(live: { metrics?: unknown; badges?: unknown }, demo: { metrics: TrustMetric[]; badges: TrustBadge[] }): TrustData {
  const metrics = cleanMetrics(live.metrics), badges = cleanBadges(live.badges);
  return {
    metrics: metrics.length ? metrics : demo.metrics,
    badges: badges.length ? badges : demo.badges,
    source: { metrics: metrics.length ? "live" : "demo", badges: badges.length ? "live" : "demo" },
  };
}

/** What the server renders: repo config, else demo. */
export function trustData(integrations: number): TrustData {
  const awards = verifiedAwards.map((a) => ({ id: a.id, platform: a.platform, mark: a.mark, category: a.category, title: a.title, year: a.year, proofUrl: a.proofUrl }));
  return resolveTrust({ metrics: LIVE_METRICS, badges: awards }, { metrics: demoMetrics(integrations), badges: DEMO_BADGES });
}
