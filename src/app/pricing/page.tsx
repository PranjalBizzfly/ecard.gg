import Link from "next/link";
import { notFound } from "next/navigation";
import { getPage, trail, pathFor, titleFor } from "@/content/registry";
import { pageMetadata } from "@/lib/seo";
import { BASE_FEATURES, PLANS } from "@/content/site";
import { PricingTable } from "@/components/interactive/PricingTable";
import { CtaBand, FaqList } from "@/components/blocks";
import { OffersButton } from "@/components/offers/OffersButton";
import { OfferHub } from "@/components/offers/OfferHub";
import { ALL_DEALS } from "@/lib/offers";
import { JsonLd } from "@/components/JsonLd";
import { Check, Minus } from "lucide-react";
import { DiscountTable } from "@/components/fair-price/FairPrice";
import "@/styles/kit/tokens.css";
import "@/styles/kit/fair-price.css";
import "@/styles/kit/offers.css";

export function generateMetadata() {
  const p = getPage("pricing");
  return p ? pageMetadata(p) : {};
}

const FAIR = [
  ["Based On Your Primary Country", "Pricing follows where your business is registered and primarily operates."],
  ["Linked To GDP Per Capita", "Each country sits in a pricing tier using World Bank GDP per capita."],
  ["Verified Before It Applies", "Once approved, the country rate is applied to your subscription at checkout."],
];

const ROWS: [string, (id: string) => string | boolean][] = [
  ["Users", (id) => PLANS.find((p) => p.id === id)!.users],
  ["Storage", (id) => PLANS.find((p) => p.id === id)!.storage],
  ["Scans per month", (id) => PLANS.find((p) => p.id === id)!.scans],
  ...BASE_FEATURES.map((f) => [f, () => true] as [string, () => boolean]),
  ["Google Contacts sync", (id) => id !== "free"],
  ["Google Calendar & Meet booking", (id) => id !== "free"],
  ["Webhooks", (id) => ["professional", "business", "enterprise"].includes(id)],
  ["White label & custom domain", (id) => ["business", "enterprise"].includes(id)],
];

export default function PricingPage() {
  const page = getPage("pricing");
  if (!page) notFound();
  return (
    <>
      <JsonLd page={page} crumbs={trail("pricing")} />
      <header className="ip ip-hero">
        <div className="container-x ip-hero-inner">
          <div className="ip-hero-grid is-centred">
            <div className="mx-auto min-w-0 max-w-3xl">
              <span className="ip-eyebrow">{page.eyebrow ?? "Pricing"}</span>
              <h1 className="ip-h1">{page.h1}</h1>
              <p className="ip-intro">{page.intro}</p>
            </div>
          </div>
        </div>
      </header>
      <div className="ip container-x ip-body">
        <PricingTable />

        <section className="ip-sec mt-10" aria-labelledby="compare-h">
          <h2 id="compare-h" className="ip-h2">Compare Plans</h2>
          <div className="ip-table">
            <table className="!min-w-[44rem]">
              <thead><tr><th scope="col">Feature</th>{PLANS.map((p) => <th key={p.id} scope="col" className="text-center">{p.name}</th>)}</tr></thead>
              <tbody>
                {ROWS.map(([label, fn]) => (
                  <tr key={label}>
                    <th scope="row">{label}</th>
                    {PLANS.map((p) => { const v = fn(p.id); return <td key={p.id} className="text-center">{typeof v === "string" ? v : v ? <Check className="mx-auto size-4 text-brand-600" aria-label="Included" /> : <Minus className="mx-auto size-4 text-ink-500" aria-label="Not included" />}</td>; })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-sm text-ink-500">Plan details verified from ecard.gg/pricing. See <Link href="/pricing/billing-and-payments" className="font-bold text-brand-600 hover:underline">Billing & Payments</Link> and the <Link href="/pricing/14-day-free-trial" className="font-bold text-brand-600 hover:underline">14-Day Free Trial</Link>.</p>
        </section>

        <p className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm">
          <span className="font-bold text-ink-950">Plan details:</span>
          {PLANS.map((p) => <Link key={p.id} href={pathFor(`pricing/${p.id}`)} className="font-bold text-brand-600 hover:underline">{titleFor(`pricing/${p.id}`)}</Link>)}
        </p>

        <section className="ip-sec mt-10" aria-labelledby="fair-h">
          <h2 id="fair-h" className="ip-h2">Fair Pricing</h2>
          <p className="mt-3 max-w-2xl text-ink-700">eCard&apos;s Fair Price Guarantee adjusts paid plan pricing by country, using GDP per capita. A country rate applies only after your business details are verified.</p>
          <ul className="my-6 grid gap-4 md:grid-cols-3">
            {FAIR.map(([t, b]) => <li key={t} className="ip-card"><h3 className="font-extrabold text-ink-950">{t}</h3><p className="mt-2 text-sm leading-relaxed text-ink-700">{b}</p></li>)}
          </ul>
          <div className="ek mb-6"><DiscountTable /></div>
          <Link href={pathFor("pricing/fair-price-guarantee")} className="btn-ghost">Read The Fair Price Guarantee</Link>
        </section>

        <div className="mt-10 flex justify-center"><OffersButton /></div>
        {/* Same data as the footer, the Offers popup and the Deals & Offers hub: src/content/offers.ts */}
        <section id="deals-offers" className="of-page is-section" aria-labelledby="deals-offers-h">
          <div className="of-head">
            <span className="ip-eyebrow">DEALS &amp; OFFERS</span>
            <h2 id="deals-offers-h" className="ip-h2"><Link href={ALL_DEALS} className="hover:underline">Deals &amp; Offers</Link></h2>
            <p>Live and upcoming offers, each with its own page of dates and exact terms.</p>
          </div>
          <OfferHub compact />
        </section>

        {page.faqs && <div className="mt-10"><FaqList id="faqs" faqs={page.faqs} heading="Pricing questions" /></div>}
      </div>
      <CtaBand />
    </>
  );
}
