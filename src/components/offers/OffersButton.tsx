"use client";

import { Gift } from "lucide-react";
import { OPEN_OFFERS } from "@/lib/offers";

export function OffersButton() {
  return <button type="button" className="btn-ghost" onClick={() => window.dispatchEvent(new Event(OPEN_OFFERS))}><Gift className="size-4" aria-hidden /> Offers &amp; Deals</button>;
}
