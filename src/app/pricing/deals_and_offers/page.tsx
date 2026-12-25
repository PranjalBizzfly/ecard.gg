import { notFound } from "next/navigation";
import { getPage, pathFor, trail } from "@/content/registry";
import { ALWAYS_ON, DEALS_HUB_SLUG } from "@/content/offers";
import { pageMetadata } from "@/lib/seo";
import { JsonLd } from "@/components/JsonLd";
import { CtaBand } from "@/components/blocks";
import { OfferHub } from "@/components/offers/OfferHub";
import "@/styles/kit/offers.css";

export function generateMetadata() {
  const p = getPage(DEALS_HUB_SLUG);
  return p ? pageMetadata(p) : {};
}

/** Deals & Offers hub: hero, filter tabs, live and upcoming offers (src/content/offers.ts) and the always-on savings. */
export default function DealsAndOffersPage() {
  const page = getPage(DEALS_HUB_SLUG);
  if (!page) notFound();
  const alwaysOn = ALWAYS_ON.map((a) => ({ ...a, href: pathFor(a.page) }));
  return (
    <div className="of-page">
      <JsonLd page={page} crumbs={trail(DEALS_HUB_SLUG)} />
      <OfferHub alwaysOn={alwaysOn} />
      <CtaBand />
    </div>
  );
}
