import { CalendarCheck, CalendarRange, Egg, Gift, Globe2, Heart, Snowflake, Sparkles, Timer, Wallet, type LucideIcon } from "lucide-react";
import type { AlwaysOnKind, OfferTheme } from "@/content/offers";

/** One icon per dated offer theme, and per always-on saving. */
const ICONS: Record<OfferTheme | AlwaysOnKind, LucideIcon> = {
  christmas: Snowflake, "boxing-day": Gift, "year-end": CalendarCheck, "new-year": Sparkles, valentines: Heart, easter: Egg,
  free: Wallet, trial: Timer, yearly: CalendarRange, fair: Globe2,
};

export function OfferIcon({ theme, className }: { theme: OfferTheme | AlwaysOnKind; className?: string }) {
  const C = ICONS[theme] ?? Gift;
  return <C className={className} aria-hidden="true" />;
}
