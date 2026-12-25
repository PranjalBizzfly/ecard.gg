import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Check, MessageSquare } from "lucide-react";
import { DEALS_HUB_SLUG, OFFERS } from "@/content/offers";
import { getPage, pathFor, titleFor, trail } from "@/content/registry";
import { PLANS, PRICING_NOTES } from "@/content/site";
import { offerBySlug, validity } from "@/lib/offers";
import { pageMetadata } from "@/lib/seo";
import { JsonLd } from "@/components/JsonLd";
import { CtaBand, FaqList } from "@/components/blocks";
import { Icon } from "@/components/Icon";
import { ContactForm } from "@/components/interactive/ContactForm";
import { OfferCountdown, Reveal, StatusPill, TiltCard } from "@/components/offers/OfferFx";
import { OfferGrid, OfferHeroValue } from "@/components/offers/OfferHub";
import { OfferIcon } from "@/components/offers/OfferIcon";
import "@/styles/kit/offers.css";

export function generateStaticParams() {
  return OFFERS.map((o) => ({ offer: o.slug }));
}

export async function generateMetadata({ params }: PageProps<"/pricing/deals_and_offers/[offer]">) {
  const { offer } = await params;
  const p = getPage(`${DEALS_HUB_SLUG}/${offer}`);
  return p ? pageMetadata(p) : {};
}

const price = (n: number | null) => (n === null ? "Custom" : n === 0 ? "₹0" : `₹${n.toLocaleString("en-IN")}`);

/** One offer: hero (value, countdown, CTA), what is included, how to claim, plans, terms and FAQ, more offers, enquiry. */
export default async function OfferPage({ params }: PageProps<"/pricing/deals_and_offers/[offer]">) {
  const { offer: slug } = await params;
  const o = offerBySlug(slug);
  const page = getPage(`${DEALS_HUB_SLUG}/${slug}`);
  if (!o || !page) notFound();
  const plans = o.plans.map((id) => PLANS.find((p) => p.id === id)).filter((p) => !!p);
  const lead = o.perks[0];
  // Terms as a compact accordion, in the same component as the FAQ.
  const terms = o.perks.map((p) => ({ q: `${p.front}: ${p.value}`, a: `${p.terms} Billing: ${p.billing} Verification: ${p.verify}` }));

  return (
    <div className="of-page" data-theme={o.theme}>
      <JsonLd page={page} crumbs={trail(page.slug)} />

      <header className="ip ip-hero of-hero">
        <div className="container-x ip-hero-inner">
          <div className="of-hero-grid">
            <div className="min-w-0">
              <div className="of-hero-tags"><StatusPill offer={o} className="is-foil" /><span className="of-badge">{o.badge}</span></div>
              <h1 className="ip-h1">{o.title}</h1>
              <p className="of-headline">{o.headline}</p>
              <p className="ip-intro">{o.summary}</p>
              <OfferHeroValue slug={o.slug} />
              <OfferCountdown offer={o} />
              <div className="ip-actions">
                <a href={o.cta.href} className="btn-primary">{o.cta.label} <ArrowRight className="size-4" aria-hidden /></a>
                <a href="#form" className="btn-ghost"><MessageSquare className="size-4" aria-hidden /> Ask About This Offer</a>
              </div>
            </div>
            <TiltCard className="of-hero-voucher" max={12}>
              <div className="of-hv" data-theme={o.theme} aria-hidden>
                <span className="of-hv-layer l1" />
                <span className="of-hv-layer l2" />
                <div className="of-hv-face">
                  <span className="of-hv-ico"><OfferIcon theme={o.theme} /></span>
                  <span className="of-hv-k">eCard · {o.badge}</span>
                  <b className="of-hv-v">{lead.value}</b>
                  <span className="of-hv-t">{lead.front}</span>
                  <span className="of-hv-perf" />
                  <span className="of-hv-date">{validity(o)}</span>
                </div>
              </div>
            </TiltCard>
          </div>
        </div>
      </header>

      <div className="container-x ip-body">
        <section className="of-sec" aria-labelledby="benefits-h">
          <h2 id="benefits-h" className="ip-h2">What&apos;s Included</h2>
          <ul className="of-benefits">
            {o.benefits.map((b, i) => (
              <Reveal key={b.title} i={i} className="of-benefit">
                <span className="of-benefit-ico"><Icon name={b.icon} /></span>
                <h3>{b.title}</h3>
                <p>{b.body}</p>
              </Reveal>
            ))}
          </ul>
        </section>

        <section className="of-sec" aria-labelledby="steps-h">
          <h2 id="steps-h" className="ip-h2">How To Claim</h2>
          <ol className="of-steps">
            {o.steps.map((s, i) => (
              <Reveal key={s.title} i={i} className="of-step">
                <span className="of-step-n" aria-hidden>{i + 1}</span>
                <h3><span className="sr-only">Step {i + 1}: </span>{s.title}</h3>
                <p>{s.body}</p>
              </Reveal>
            ))}
          </ol>
        </section>

        <section className="of-sec" aria-labelledby="plans-h">
          <h2 id="plans-h" className="ip-h2">Plans That Fit This Offer</h2>
          <p className="of-sec-intro">{PRICING_NOTES.currency} {PRICING_NOTES.yearly}</p>
          <ul className="of-plans">
            {plans.map((p, i) => (
              <Reveal key={p.id} i={i} className="of-plan">
                {i === 0 && <span className="of-plan-best">Best Fit</span>}
                <h3>{p.name}</h3>
                <p className="of-plan-price"><b>{price(p.price)}</b>{p.price !== null && <span>/month</span>}</p>
                <ul>
                  <li><Check aria-hidden />{p.users} users</li>
                  <li><Check aria-hidden />{p.storage} storage</li>
                  <li><Check aria-hidden />{p.scans} scans a month</li>
                </ul>
                <Link href={pathFor(`pricing/${p.id}`)} className="of-cta-link">{titleFor(`pricing/${p.id}`)} <ArrowRight aria-hidden /></Link>
              </Reveal>
            ))}
          </ul>
          <p className="mt-4 text-sm"><Link href="/pricing" className="font-bold text-brand-600 hover:underline">Compare every plan on Pricing</Link></p>
        </section>

        <div className="of-sec of-qa">
          <FaqList faqs={terms} heading="Terms & Eligibility" bare />
          <FaqList faqs={o.faqs} heading={`${o.title} Questions`} bare />
        </div>

        <section className="of-sec" aria-labelledby="more-h">
          <div className="of-more-head">
            <h2 id="more-h" className="ip-h2">More Live &amp; Upcoming Offers</h2>
            <Link href={`/${DEALS_HUB_SLUG}`} className="btn-ghost">See All Offers <ArrowRight className="size-4" aria-hidden /></Link>
          </div>
          <OfferGrid exclude={o.slug} />
        </section>

        <section id="form" className="of-sec of-form" aria-labelledby="form-h">
          <h2 id="form-h" className="ip-h2">Ask About This Offer</h2>
          <div className="mt-6"><ContactForm subject={`eCard ${o.title} enquiry`} formId="deal-enquiry" /></div>
        </section>
      </div>

      <CtaBand title={`${o.title}: Start With The Cards You Already Have.`} />
    </div>
  );
}
