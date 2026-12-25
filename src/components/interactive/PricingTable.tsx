"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { MotionConfig, motion } from "motion/react";
import { BASE_FEATURES, PLANS, PRICING_NOTES, isAccountLink } from "@/content/site";
import { currencyFor, detectCountry, money, type Source } from "@/lib/currency";

/** The three plan cards; Free and Enterprise sit in the strip underneath. */
const CARD_IDS = ["starter", "professional", "business"];
const CARDS = PLANS.filter((p) => CARD_IDS.includes(p.id));
const OTHERS = PLANS.filter((p) => !CARD_IDS.includes(p.id));

export function PricingTable() {
  const [cycle, setCycle] = useState<"monthly" | "yearly">("monthly");
  // Before detection (and in the prerendered page) the approved INR list prices are shown.
  const [geo, setGeo] = useState<{ country: string | null; source: Source } | null>(null);
  useEffect(() => {
    let live = true;
    const run = async () => {
      const edge = await fetch("/api/geo").then((r) => r.json()).then((d: { country: string | null }) => d.country).catch(() => null);
      if (live) setGeo(detectCountry(edge, Intl.DateTimeFormat().resolvedOptions().timeZone, navigator.languages ?? []));
    };
    run();
    return () => { live = false; };
  }, []);
  const currency = geo ? currencyFor(geo.country) : "INR";
  const country = geo?.country ? new Intl.DisplayNames(["en"], { type: "region" }).of(geo.country) : "Unknown country";
  // Only INR prices are approved; other currencies are quoted.
  const priced = currency === "INR";

  return (
    <MotionConfig reducedMotion="user">
    <div>
      <p className="geo-bar" aria-live="polite">
        {geo ? <><b>{country}</b> <span>from {geo.source === "default" ? "the default setting" : geo.source}</span> <b>{currency}</b></> : "Checking your country…"}
      </p>
      <div className="flex flex-col items-center gap-3">
        <div role="radiogroup" aria-label="Billing cycle" className="inline-flex rounded-full border border-ink-100 bg-surface p-1 shadow-sm">
          {(["monthly", "yearly"] as const).map((c) => (
            <button key={c} type="button" role="radio" aria-checked={cycle === c} onClick={() => setCycle(c)}
              className={`rounded-full px-5 py-2 text-sm font-semibold capitalize transition ${cycle === c ? "bg-brand-600 text-white dark:bg-night" : "text-ink-500 hover:text-ink-950"}`}>
              {c === "monthly" ? "Monthly" : "Yearly"}{c === "yearly" && <span className="ml-2 rounded-full bg-mint-100 px-2 py-0.5 text-[11px] text-mint-600">Save ~2 Months</span>}
            </button>
          ))}
        </div>
        <p className="min-h-5 text-center text-sm text-ink-500" aria-live="polite">
          {cycle === "yearly" ? PRICING_NOTES.yearly : "Monthly prices shown. Cancel any time."}
        </p>
      </div>

      <div className="mt-10 grid gap-4 lg:grid-cols-3">
        {CARDS.map((p, i) => (
          <motion.div key={p.id} initial={{ opacity: 0, y: 28 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.1 }}
            transition={{ duration: 0.55, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] }} whileHover={{ y: -6 }}
            className={`pc-card relative flex h-full flex-col rounded-3xl border p-7 ${p.popular ? "pc-popular border-brand-600 bg-surface shadow-xl shadow-brand-600/10 ring-1 ring-brand-600" : "border-ink-100 bg-surface"}`}>
            {p.popular && <span className="absolute -top-3 left-6 rounded-full bg-brand-600 px-3 py-1 text-xs font-semibold text-white">Popular</span>}
            <h3 className="text-lg font-semibold">{p.name}</h3>
            <p className="text-sm text-ink-500">{p.audience}</p>
            <p className="mt-5 flex flex-wrap items-baseline gap-x-1 tabular-nums">
              {priced && p.price !== null
                ? <><span className="text-4xl font-bold tracking-tight">{money(p.price, currency)}</span><span className="text-sm text-ink-500">/mo</span></>
                : <><span className="text-2xl font-bold">Custom Quote</span><span className="block basis-full text-sm text-ink-500">quoted in {currency}</span></>}
            </p>
            {priced && cycle === "yearly" ? <p className="mt-1 text-xs text-ink-500">Monthly equivalent shown · yearly total at checkout</p> : null}
            <dl className="mt-5 grid grid-cols-3 gap-2 rounded-xl bg-ink-50 p-3 text-center text-xs tabular-nums">
              <div><dt className="text-ink-500">Users</dt><dd className="font-semibold">{p.users}</dd></div>
              <div><dt className="text-ink-500">Storage</dt><dd className="font-semibold">{p.storage}</dd></div>
              <div><dt className="text-ink-500">Scans/mo</dt><dd className="font-semibold">{p.scans}</dd></div>
            </dl>
            <ul className="mt-5 flex-1 space-y-2 text-sm">
              {[...p.extras, ...BASE_FEATURES].map((f) => <li key={f} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-mint-600" aria-hidden />{f}</li>)}
            </ul>
            {!isAccountLink(p.cta.href) && <a href={p.id === "business" ? p.cta.href.replace("monthly", cycle) : p.cta.href} className={`mt-6 ${p.popular ? "btn-primary" : "btn-ghost"}`}>{p.cta.label}</a>}
          </motion.div>
        ))}
      </div>
      <ul className="mt-4 grid gap-3 md:grid-cols-2">
        {OTHERS.map((p) => (
          <li key={p.id} className="plan-strip">
            <span><b>{p.name}</b> <b>{p.price === 0 ? money(0, currency) : "Custom Quote"}</b> <small>{p.users} users · {p.storage} · {p.scans} scans a month</small></span>
            {!isAccountLink(p.cta.href) && <a href={p.cta.href} className="btn-ghost">{p.cta.label}</a>}
          </li>
        ))}
      </ul>
    </div>
    </MotionConfig>
  );
}
