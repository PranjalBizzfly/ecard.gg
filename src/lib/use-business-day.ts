import { useSyncExternalStore } from "react";
import { businessDay } from "./offers";

/** The day this site was built (next.config.ts), the same in the server HTML and the browser bundle. */
export const BUILD_DAY = process.env.BUILD_DAY ?? businessDay();

// Checked once a minute, so a tab left open moves on at midnight.
const everyMinute = (onChange: () => void) => { const t = setInterval(onChange, 60_000); return () => clearInterval(t); };

/** Today in the business time zone. The build day in prerendered HTML and during hydration, the real day right after. */
export const useBusinessDay = () => useSyncExternalStore(everyMinute, () => businessDay(), () => BUILD_DAY);
