"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Gift, Snowflake, Sparkles } from "lucide-react";
import { activeCampaigns, businessDay, campaignEnd, currentDeals, validity } from "@/lib/offers";

export interface DealCard { href: string; title: string; blurb: string }

function Countdown({ end, now }: { end: Date; now: number }) {
  const s = Math.max(0, Math.floor((end.getTime() - now) / 1000));
  const parts: [string, number][] = [["Days", Math.floor(s / 86400)], ["Hours", Math.floor(s / 3600) % 24], ["Mins", Math.floor(s / 60) % 60], ["Secs", s % 60]];
  return <div className="deal-count" role="timer" aria-label="Time left">{parts.map(([k, n]) => <div key={k}><b>{String(n).padStart(2, "0")}</b><span>{k}</span></div>)}</div>;
}

const iconFor = (href: string) => (href.includes("christmas") ? Snowflake : href.includes("new-year") ? Sparkles : Gift);

/** Live offers (checked in the browser, so prerendered HTML never shows an expired one) and every campaign page. */
export function SeasonalDeals({ pages }: { pages: DealCard[] }) {
  // 0 until the first tick in the browser.
  const [now, setNow] = useState(0);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const t = setInterval(tick, 1000);
    return () => { clearTimeout(first); clearInterval(t); };
  }, []);
  const live = now ? activeCampaigns(new Date(now)) : [];
  // The same list as the footer, so both always agree.
  const dated = new Map(now ? currentDeals(businessDay(new Date(now))).map((d) => [`/${d.slug}`, d]) : []);
  return (
    <section id="deals" className="deals" aria-labelledby="deals-h">
      <div className="deals-head">
        <span className="ip-eyebrow">DEALS &amp; OFFERS</span>
        <h2 id="deals-h" className="ip-h2">Seasonal Deals And Offers</h2>
        <p>Live offers with their dates, and every campaign page in one place.</p>
      </div>
      {live.map((o) => (
        <article key={o.slug} className="deal-live offer" data-theme={o.theme}>
          <div>
            <span className="offer-badge">Live Now</span>
            <h3>{o.title}</h3>
            <p>{o.description}</p>
            {o.discount && <p className="offer-off">{o.discount}</p>}
            <p className="offer-valid">Valid {validity(o)}</p>
            <Link href={`/${o.slug}`} className="offer-cta">{o.ctaLabel ?? "See Details"}</Link>
          </div>
          <Countdown end={campaignEnd(o)} now={now} />
        </article>
      ))}
      <ul className="deals-grid">
        {pages.map((p) => {
          const c = dated.get(p.href);
          const Icon = iconFor(p.href);
          return (
            <li key={p.href}>
              <Link href={p.href} className="deal-card" data-live={c?.status === "live" ? "" : undefined}>
                <span className="deal-ico" aria-hidden><Icon /></span>
                {c && <span className="offer-badge">{c.status === "live" ? (c.published && c.discount) || "Live now" : "Upcoming"}</span>}
                <h3>{p.title}</h3>
                <p>{p.blurb}</p>
                <span className="deal-more">Dates and terms →</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
