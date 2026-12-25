"use client";

import Link from "next/link";
import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, CalendarDays, Infinity as Always } from "lucide-react";
import type { AlwaysOnOffer, Offer } from "@/content/offers";
import { ALL_DEALS, datedOffers, offerBySlug, offerHighlight, offerPath, validity } from "@/lib/offers";
import { useBusinessDay } from "@/lib/use-business-day";
import { useLiveOffers } from "@/lib/use-live-offers";
import { CopyCode, OfferCountdown, Reveal, ShortCountdown, StatusPill, TiltCard, useOfferStatus } from "./OfferFx";
import { OfferIcon } from "./OfferIcon";

/** An always-on saving with its page already resolved (pages resolve pathFor on the server). */
export type AlwaysOnCard = AlwaysOnOffer & { href: string };

/** A live or upcoming offer: status, icon, highlighted value, dates, code pill and the Claim CTA. */
function OfferCard({ o, i }: { o: Offer; i: number }) {
  const status = useOfferStatus(o);
  const hl = offerHighlight(o);
  const href = offerPath(o);
  return (
    <Reveal i={i} className="of-oc-li">
      <TiltCard className="of-oc-tilt" max={6}>
        <article className="of-oc" data-theme={o.theme} data-status={status ?? "pending"} aria-labelledby={`oc-${o.slug}`}>
          {status === "live" && <span className="of-oc-ring" aria-hidden><i /></span>}
          <div className="of-oc-head">
            <span className="of-oc-ico"><OfferIcon theme={o.theme} /></span>
            <StatusPill offer={o} className="is-foil" />
          </div>
          <span className="of-oc-badge">{o.badge}</span>
          <h3 id={`oc-${o.slug}`} className="of-oc-title"><Link href={href}>{o.title}</Link></h3>
          <p className="of-oc-value"><b>{hl.value}</b><span>{hl.label}</span></p>
          <p className="of-oc-sum">{o.summary}</p>
          <p className="of-oc-date"><CalendarDays aria-hidden /><span><ShortCountdown offer={o} />{status && <small>{validity(o)}</small>}</span></p>
          <div className="of-oc-foot">
            <CopyCode code={o.code} link={href} label={o.title} />
            <Link href={href} className="of-oc-cta" aria-label={`Claim ${o.title}`}>Claim Offer <ArrowRight aria-hidden /></Link>
          </div>
        </article>
      </TiltCard>
    </Reveal>
  );
}

function AlwaysOnItem({ a, i }: { a: AlwaysOnCard; i: number }) {
  return (
    <Reveal i={i} className="of-oc-li">
      <TiltCard className="of-oc-tilt" max={6}>
        <article className="of-oc is-always" data-status="always" aria-labelledby={`oc-${a.id}`}>
          <div className="of-oc-head">
            <span className="of-oc-ico"><OfferIcon theme={a.id} /></span>
            <span className="of-pill" data-status="always">Always On</span>
          </div>
          <span className="of-oc-badge">No end date</span>
          <h3 id={`oc-${a.id}`} className="of-oc-title"><Link href={a.href}>{a.title}</Link></h3>
          <p className="of-oc-value"><b>{a.value}</b><span>Every day</span></p>
          <p className="of-oc-sum">{a.summary}</p>
          <p className="of-oc-date"><Always aria-hidden /><span><span className="of-sc">Available all year</span></span></p>
          <div className="of-oc-foot">
            <CopyCode link={a.href} label={a.title} />
            <Link href={a.href} className="of-oc-cta" aria-label={`Claim ${a.title}`}>Claim Offer <ArrowRight aria-hidden /></Link>
          </div>
        </article>
      </TiltCard>
    </Reveal>
  );
}

const Grid = ({ children, label }: { children: React.ReactNode; label?: string }) => <ul className="of-grid" aria-label={label}>{children}</ul>;

/** Every other live and upcoming offer, as cards, for jumping between offer pages. */
export function OfferGrid({ exclude, max = 6 }: { exclude: string; max?: number }) {
  const { offers } = useLiveOffers();
  const others = datedOffers(useBusinessDay(), offers).filter((o) => o.slug !== exclude).slice(0, max);
  if (!others.length) return <p className="of-empty">No other offer is live or coming up yet. <Link href={ALL_DEALS}>See Deals &amp; Offers</Link>.</p>;
  return <Grid label="More offers">{others.map((o, i) => <OfferCard key={o.slug} o={o} i={i} />)}</Grid>;
}

/** The offer page hero's value box and code pill, with live updates applied in the browser. */
export function OfferHeroValue({ slug }: { slug: string }) {
  const { offers } = useLiveOffers();
  const o = offerBySlug(slug, offers);
  if (!o) return null;
  const hl = offerHighlight(o);
  return (
    <div className="of-hero-value">
      <p className="of-hl"><span>{hl.label}</span><b>{hl.value}</b></p>
      <CopyCode code={o.code} link={offerPath(o)} label={o.title} />
    </div>
  );
}

type Tab = "all" | "live" | "upcoming" | "always";

/**
 * Deals & Offers, from src/content/offers.ts with live updates from Master Dashboard applied.
 * Full: hero banner, filter tabs and grouped grids. `compact` (inside /pricing): live and the next three upcoming.
 */
export function OfferHub({ compact = false, alwaysOn = [] }: { compact?: boolean; alwaysOn?: AlwaysOnCard[] }) {
  const { offers, live: fromLive } = useLiveOffers();
  const all = datedOffers(useBusinessDay(), offers);
  const live = all.filter((o) => o.status === "live");
  const upcoming = all.filter((o) => o.status === "upcoming");
  const [tab, setTab] = useState<Tab>("all");
  const calm = useReducedMotion();

  if (compact) {
    const list = [...live, ...upcoming.slice(0, 3)];
    return (
      <div className="of-hub">
        {list.length ? <Grid label="Live and upcoming offers">{list.map((o, i) => <OfferCard key={o.slug} o={o} i={i} />)}</Grid>
          : <p className="of-empty">There is no live or upcoming offer right now. <Link href="/pricing">See plans and pricing</Link>.</p>}
        <div className="of-hub-foot"><Link href={ALL_DEALS} className="btn-primary">See All Offers <ArrowRight className="size-4" aria-hidden /></Link></div>
      </div>
    );
  }

  const featured = live[0] ?? upcoming[0];
  const tabs: [Tab, string, number][] = [["all", "All", live.length + upcoming.length + alwaysOn.length], ["live", "Live Now", live.length], ["upcoming", "Upcoming", upcoming.length], ["always", "Always On", alwaysOn.length]];
  const show = (t: Tab) => tab === "all" || tab === t;
  const group = (t: Tab, title: string, body: React.ReactNode, n: number) => show(t) && (
    <section className="of-group" aria-labelledby={`of-g-${t}`} key={t}>
      <h2 id={`of-g-${t}`} className="of-group-h"><span className="of-dot" data-status={t} aria-hidden />{title}<span className="of-group-n">{n}</span></h2>
      {body}
    </section>
  );

  return (
    <>
      <header className="ip ip-hero of-hero is-hub">
        <div className="container-x ip-hero-inner">
          <div className="of-hh">
            <div className="min-w-0">
              <span className="of-badge">Pricing · Deals &amp; Offers</span>
              <h1 className="ip-h1">Deals &amp; Offers</h1>
              <p className="of-headline">Save on eCard, on terms you can check.</p>
              <p className="ip-intro">Live and upcoming offers with exact dates, plus the savings that never end: the ₹0 Free plan, the 14-day Professional trial, yearly billing and the Fair Price Guarantee.</p>
              <div className="of-hh-status">
                <span className="of-live-chip" data-on={live.length > 0 || undefined}><span className="of-pulse" aria-hidden />{live.length ? `${live.length} live now` : "Nothing live today"}</span>
                <span className="of-up-chip">{upcoming.length} upcoming</span>
                <span className="of-src">{fromLive ? "Includes live offer updates" : "Standard offers from eCard's published plans"}</span>
              </div>
            </div>
            {featured && (
              <TiltCard className="of-hh-card" max={9}>
                <Link href={offerPath(featured)} className="of-hh-voucher" data-theme={featured.theme}>
                  <span className="of-hh-top"><StatusPill offer={featured} className="is-foil" /><span className="of-hh-ico" aria-hidden><OfferIcon theme={featured.theme} /></span></span>
                  <span className="of-hh-title">{featured.title}</span>
                  <span className="of-hh-v">{offerHighlight(featured).value}</span>
                  <span className="of-hh-t">{offerHighlight(featured).label}</span>
                  <span className="of-hh-perf" aria-hidden />
                  <OfferCountdown offer={featured} />
                  <span className="of-oc-cta">Claim Offer <ArrowRight aria-hidden /></span>
                </Link>
              </TiltCard>
            )}
          </div>
          <div className="of-tabs" role="group" aria-label="Filter offers">
            {tabs.map(([t, label, n]) => (
              <button key={t} type="button" className="of-tab" aria-pressed={tab === t} onClick={() => setTab(t)}>
                {tab === t && <motion.span layoutId="of-tab-pill" className="of-tab-pill" transition={calm ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 34 }} />}
                <span className="of-tab-l">{label}</span><span className="of-tab-n">{n}</span>
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className="container-x ip-body">
        <div className="of-hub" key={tab}>
          {group("live", "Live Now", live.length
            ? <Grid>{live.map((o, i) => <OfferCard key={o.slug} o={o} i={i} />)}</Grid>
            : <p className="of-empty">No dated offer is live today. The always-on savings below apply every day.</p>, live.length)}
          {group("upcoming", "Upcoming", upcoming.length
            ? <Grid>{upcoming.map((o, i) => <OfferCard key={o.slug} o={o} i={i} />)}</Grid>
            : <p className="of-empty">No upcoming offer is scheduled yet.</p>, upcoming.length)}
          {alwaysOn.length > 0 && group("always", "Always On", <Grid>{alwaysOn.map((a, i) => <AlwaysOnItem key={a.id} a={a} i={i} />)}</Grid>, alwaysOn.length)}
        </div>
      </div>
    </>
  );
}
