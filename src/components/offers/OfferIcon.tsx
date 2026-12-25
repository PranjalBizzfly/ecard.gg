import { CalendarCheck, Egg, Gift, Heart, Snowflake, Sparkles, type LucideIcon } from "lucide-react";
import type { OfferTheme } from "@/content/offers";

const ICONS: Record<OfferTheme, LucideIcon> = {
  christmas: Snowflake, "boxing-day": Gift, "year-end": CalendarCheck, "new-year": Sparkles, valentines: Heart, easter: Egg,
};

export function OfferIcon({ theme, className }: { theme: OfferTheme; className?: string }) {
  const C = ICONS[theme] ?? Gift;
  return <C className={className} aria-hidden="true" />;
}
