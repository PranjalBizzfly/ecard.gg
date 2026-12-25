"use client";

import Link from "next/link";
import { ArrowRight, CalendarDays } from "lucide-react";
import { OFFERS, type Offer } from "@/content/offers";
import { ALL_DEALS, datedOffers, offerPath, validity } from "@/lib/offers";
import { useBusinessDay } from "@/lib/use-business-day";
import { OfferCountdown, Reveal, StatusPill, TiltCard } from "./OfferFx";
import { OfferIcon } from "./OfferIcon";

function LiveVoucher({ o }: { o: Offer }) {
  return (
    <TiltCard className="of-voucher" max={7}>
      <Link href={offerPath(o)} className="of-voucher-link" data-theme={o.theme}>
        <span className="of-voucher-art" aria-hidden><OfferIcon theme={o.theme} /></span>
        <span className="of-voucher-main">
          <span className="of-voucher-top"><StatusPill offer={o} className="is-foil" /><span className="of-badge">{o.badge}</span></span>
          <span className="of-voucher-title">{o.title}</span>
          <span className="of-voucher-sum">{o.summary}</span>
          {o.discount && <span className="of-voucher-off">{o.discount}</span>}
          <span className="of-cta-link">View Offer <ArrowRight aria-hidden /></span>
        </span>
        <span className="of-voucher-stub"><OfferCountdown offer={o} /></span>
      </Link>
    </TiltCard>
  );
}

function UpcomingTicket({ o, i, reveal = true }: { o: Offer; i: number; reveal?: boolean }) {
  const card = (
      <TiltCard className="of-card" max={9}>
        <Link href={offerPath(o)} className="of-card-link" data-theme={o.theme}>
          <span className="of-card-ico" aria-hidden><OfferIcon theme={o.theme} /></span>
          <StatusPill offer={o} />
          <span className="of-card-title">{o.title}</span>
          <span className="of-card-sum">{o.summary}</span>
          <span className="of-card-date"><CalendarDays aria-hidden />{validity(o)}</span>
          <span className="of-cta-link">Dates And Terms <ArrowRight aria-hidden /></span>
        </Link>
      </TiltCard>
  );
  // A sideways scroller never scrolls its cards into view vertically, so the strip skips the reveal.
  return reveal ? <Reveal i={i}>{card}</Reveal> : <li>{card}</li>;
}

/** Every other live and upcoming offer in a swipeable row, for jumping between offer pages. */
export function OfferStrip({ exclude }: { exclude: string }) {
  const others = datedOffers(useBusinessDay(), OFFERS).filter((o) => o.slug !== exclude);
  if (!others.length) return <p className="of-empty">No other offer is live or coming up yet. <Link href={ALL_DEALS}>See Deals &amp; Offers</Link>.</p>;
  return <ul className="of-strip">{others.map((o, i) => <UpcomingTicket key={o.slug} o={o} i={i} reveal={false} />)}</ul>;
}

/**
 * Live and upcoming offers from src/content/offers.ts, classified by today's date in the browser.
 * `compact` is the Deals & Offers section inside /pricing; the full hub lives at /pricing/deals_and_offers.
 */
export function OfferHub({ compact = false, exclude }: { compact?: boolean; exclude?: string }) {
  const all = datedOffers(useBusinessDay(), OFFERS).filter((o) => o.slug !== exclude);
  const live = all.filter((o) => o.status === "live");
  const upcoming = all.filter((o) => o.status === "upcoming").slice(0, compact ? 3 : undefined);
  if (!all.length) return <p className="of-empty">There is no live or upcoming offer right now. <Link href="/pricing">See plans and pricing</Link>.</p>;
  return (
    <div className="of-hub">
      {live.length > 0 && (
        <section aria-labelledby={compact ? "of-live-c" : "of-live"} className="of-group">
          <h3 id={compact ? "of-live-c" : "of-live"} className="of-group-h"><span className="of-dot" data-status="live" aria-hidden />Live Offers</h3>
          <div className="of-vouchers">{live.map((o) => <LiveVoucher key={o.slug} o={o} />)}</div>
        </section>
      )}
      {upcoming.length > 0 && (
        <section aria-labelledby={compact ? "of-up-c" : "of-up"} className="of-group">
          <h3 id={compact ? "of-up-c" : "of-up"} className="of-group-h"><span className="of-dot" data-status="upcoming" aria-hidden />Upcoming Offers</h3>
          <ul className="of-cards">{upcoming.map((o, i) => <UpcomingTicket key={o.slug} o={o} i={i} />)}</ul>
        </section>
      )}
      {compact && <div className="of-hub-foot"><Link href={ALL_DEALS} className="btn-primary">See All Offers <ArrowRight className="size-4" aria-hidden /></Link></div>}
    </div>
  );
}
