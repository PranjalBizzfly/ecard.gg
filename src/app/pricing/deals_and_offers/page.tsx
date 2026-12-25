import { notFound } from "next/navigation";
import { getPage, trail } from "@/content/registry";
import { DEALS_HUB_SLUG } from "@/content/offers";
import { pageMetadata } from "@/lib/seo";
import { JsonLd } from "@/components/JsonLd";
import { CtaBand } from "@/components/blocks";
import { OfferHub } from "@/components/offers/OfferHub";
import { OffersButton } from "@/components/offers/OffersButton";
import "@/styles/kit/offers.css";

export function generateMetadata() {
  const p = getPage(DEALS_HUB_SLUG);
  return p ? pageMetadata(p) : {};
}

/** Deals & Offers hub: every live and upcoming offer from src/content/offers.ts, each linking to its own page. */
export default function DealsAndOffersPage() {
  const page = getPage(DEALS_HUB_SLUG);
  if (!page) notFound();
  const crumbs = trail(DEALS_HUB_SLUG);
  return (
    <div className="of-page">
      <JsonLd page={page} crumbs={crumbs} />
      <header className="ip ip-hero of-hero is-hub">
        <div className="container-x ip-hero-inner">
          <div className="mx-auto max-w-3xl text-center">
            <span className="ip-eyebrow">Pricing · Deals &amp; Offers</span>
            <h1 className="ip-h1">Deals &amp; Offers</h1>
            <p className="ip-intro">Live and upcoming offers, each with its dates and exact terms. Every saving listed is one eCard publishes: the ₹0 Free plan, the 14-day Professional trial, yearly billing and the Fair Price Guarantee.</p>
            <div className="mt-6 flex justify-center"><OffersButton /></div>
          </div>
        </div>
      </header>
      <div className="container-x ip-body">
        <h2 className="sr-only">Current Offers</h2>
        <OfferHub />
      </div>
      <CtaBand />
    </div>
  );
}
