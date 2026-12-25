"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** Draws the default site footer except on routes that draw their own (the landing page). */
export function FooterSlot({ hideOn, children }: { hideOn: string[]; children: ReactNode }) {
  return hideOn.includes(usePathname()) ? null : children;
}
