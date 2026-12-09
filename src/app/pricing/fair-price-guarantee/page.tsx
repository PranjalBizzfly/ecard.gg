import { notFound } from "next/navigation";
import { getPage, trail } from "@/content/registry";
import { pageMetadata } from "@/lib/seo";
import { JsonLd } from "@/components/JsonLd";
import { FairPriceContent } from "@/components/fair-price/FairPrice";
import "@/styles/kit/tokens.css";
import "@/styles/kit/fair-price.css";

const SLUG = "pricing/fair-price-guarantee";

export function generateMetadata() {
  const p = getPage(SLUG);
  return p ? pageMetadata(p) : {};
}

/** Fair Price Guarantee: pricing commitments, plan and (draft) country breakdown, FAQs. */
export default function FairPricePage() {
  const page = getPage(SLUG);
  if (!page) notFound();
  return (
    <>
      <JsonLd page={page} crumbs={trail(SLUG)} />
      <FairPriceContent crumbs={trail(SLUG)} faqs={page.faqs ?? []} />
    </>
  );
}
