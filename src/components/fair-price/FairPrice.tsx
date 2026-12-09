"use client";

/* Fair Price Guarantee (/pricing/fair-price-guarantee): eCard's pricing commitments, an interactive breakdown
   (by plan, and by country under the DRAFT country-based policy), FAQs and a closing call to action.
   Plan facts come from PLANS / PRICING_NOTES (src/content/site.ts); country tiers and rates from
   src/content/fair-price.ts. Never add a figure that is not in those files (no refund terms, no yearly
   totals, no discount rates until DISCOUNTS_APPROVED). */

import { useDeferredValue, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import Link from "next/link";
import { AnimatePresence, MotionConfig, motion, useScroll, useTransform } from "motion/react";
import { PLANS } from "@/content/site";
import { COUNTRIES, DISCOUNTS_APPROVED, GDP_SOURCE, TIERS, rateText, tierById, type CountryRow, type TierId } from "@/content/fair-price";

const EASE = [0.22, 1, 0.36, 1] as const;
const reveal = { initial: { opacity: 0, y: 24 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, amount: 0.15 } };
const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;
const reduced = () => typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

function Heading({ eyebrow, title, lead }: { eyebrow: string; title: string; lead?: ReactNode }) {
  return (
    <motion.div className="pp-heading" {...reveal} transition={{ duration: 0.5, ease: EASE }}>
      <span className="lpx-eyebrow">{eyebrow}</span>
      <h2>{title}</h2>
      {lead && <p>{lead}</p>}
    </motion.div>
  );
}

const Icon = ({ d, size = 20 }: { d: string; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);
const I = {
  tag: "M20 12l-8 8-9-9V3h8zM7.5 7.5h.01",
  gift: "M20 12v9H4v-9M2 7h20v5H2zM12 22V7M12 7H7.5a2.5 2.5 0 1 1 0-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 1 0 0-5C13 2 12 7 12 7z",
  door: "M13 4h3a2 2 0 0 1 2 2v14M2 20h20M13 20V4l-7 2v14M10 12h.01",
  list: "M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01",
  check: "M5 12.5l4.2 4.2L19 7",
  chev: "M6 9l6 6 6-6",
  info: "M12 16v-4M12 8h.01M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z",
};

/* ---------- commitments (verified facts only) ---------- */
const PAID = PLANS.filter((p) => p.price != null && p.price > 0);
const COMMITMENTS = [
  { icon: I.tag, title: "Prices Published In INR", body: `Every plan price is on the pricing page: ₹0 for Free, then ${PAID.map((p) => `${inr(p.price!)} for ${p.name}`).join(", ")} a month. Enterprise is priced with sales. GST is applied where applicable.` },
  { icon: I.gift, title: "Try It Before You Pay", body: "The Free plan costs ₹0 with 5 users, 1 GB of storage and 50 scans a month. New workspaces also get a 14-day Professional trial, with no card needed." },
  { icon: I.door, title: "Cancel Any Time", body: "Pay monthly or yearly. Cancel any time and keep access until the end of your billing period. Bulk export is on every plan, so your contacts stay yours." },
  { icon: I.list, title: "Costs Spelled Out", body: "If you bring your own AI key, AI usage is billed by that provider, not by eCard. Pay by UPI, net banking, wallets, EMI or cards in India, or by card from abroad." },
];

const BASE_SET = "AI scanning, contacts, tags and events, bulk import and export, email outreach, WhatsApp, the digital card and the Telegram bot";

/* ---------- country policy (DRAFT) ---------- */
const RULES: { title: string; body: string }[] = [
  { title: "Eligible Countries", body: "Every country in the table can apply. Countries without current GDP data are reviewed individually rather than excluded." },
  { title: "Business Size", body: "The programme is intended for individuals, small and mid-sized businesses, startups, non-profits and educational organisations. Large enterprises and subsidiaries of multinational groups pay standard pricing." },
  { title: "Primary Country Verification", body: "We confirm your primary country from business registration, tax or billing records. A VPN, a virtual office or a single team member abroad does not change your tier." },
  { title: "Billing And Payment", body: "The billing address and payment method must match the verified country. In India you can pay by UPI, net banking, wallets, EMI or cards; international customers pay by card. Local currency is shown at checkout for supported countries." },
  { title: "Monthly And Annual Billing", body: "Approved discounts apply to the paid plans (Starter, Professional and Business), billed monthly or yearly. The Free plan is already free, and Enterprise pricing is agreed with sales." },
  { title: "Validity And Policy Changes", body: "Tiers are reviewed periodically as World Bank data is updated. If your tier changes, the new rate applies from your next renewal, never mid-term." },
  { title: "Combining Offers", body: "Country discounts cannot be combined with other promotions, coupons or seasonal campaigns. Where several apply, the single largest reduction is used." },
  { title: "Fair Use", body: "eCard may withdraw a discount obtained with inaccurate information. We will tell you first and give you the chance to correct the details." },
];
const STEPS = [
  "Choose the Starter, Professional or Business plan that fits your team.",
  "Find your primary country in the table to see its tier.",
  "Share your registered business name, country and website with the sales team.",
  "We confirm your tier and the rate that applies, then apply it at checkout.",
];

/* ---------- discount table ---------- */
type SortKey = "name" | "code" | "gdp" | "discount";
type SortState = { key: SortKey; dir: 1 | -1 };
const TIER_ORDER: Record<TierId, number> = { "tier-3": 0, "tier-2": 1, "tier-1": 2, standard: 3, review: 4 };

function discountText(c: CountryRow): string {
  const t = tierById(c.tier);
  if (t.id === "review") return "Reviewed individually";
  if (t.discount === 0) return "None (list price)";
  return DISCOUNTS_APPROVED && t.discount != null ? `${t.discount}%` : "Rate To Be Confirmed";
}

function Th({ k, sort, onSort, children }: { k: SortKey; sort: SortState; onSort: (k: SortKey) => void; children: ReactNode }) {
  const active = sort.key === k;
  return (
    <th scope="col" aria-sort={active ? (sort.dir === 1 ? "ascending" : "descending") : "none"}>
      <button type="button" className="fp-sort" onClick={() => onSort(k)} data-active={active}>
        {children}
        <span aria-hidden="true">{active ? (sort.dir === 1 ? "↑" : "↓") : "↕"}</span>
      </button>
    </th>
  );
}

function DiscountTable() {
  const [q, setQ] = useState("");
  const [region, setRegion] = useState("all");
  const [tier, setTier] = useState<"all" | TierId>("all");
  const [sort, setSort] = useState<SortState>({ key: "gdp", dir: 1 }); // lowest GDP per capita first
  const query = useDeferredValue(q.trim().toLowerCase());

  const regions = useMemo(() => [...new Set(COUNTRIES.map((c) => c.region))].sort(), []);
  const rows = useMemo(() => {
    const list = COUNTRIES.filter(
      (c) =>
        (region === "all" || c.region === region) &&
        (tier === "all" || c.tier === tier) &&
        (!query || c.name.toLowerCase().includes(query) || c.code3.toLowerCase() === query || c.code.toLowerCase() === query),
    );
    const val = (c: CountryRow): string | number | null =>
      sort.key === "name" ? c.name : sort.key === "code" ? c.code3 : sort.key === "gdp" ? c.gdpPerCapita : c.tier === "review" ? null : TIER_ORDER[c.tier];
    return [...list].sort((a, b) => {
      const x = val(a), y = val(b);
      if (x == null || y == null) return x == null && y == null ? a.name.localeCompare(b.name) : x == null ? 1 : -1;
      const r = typeof x === "string" ? x.localeCompare(y as string) : x - (y as number);
      return (r || a.name.localeCompare(b.name)) * sort.dir;
    });
  }, [query, region, tier, sort]);

  const sortBy = (key: SortKey) => setSort((s) => ({ key, dir: s.key === key ? ((-s.dir) as 1 | -1) : 1 }));
  const th = { sort, onSort: sortBy };
  const reset = () => { setQ(""); setRegion("all"); setTier("all"); };
  const filtered = q || region !== "all" || tier !== "all";

  return (
    <div className="fp-table-card lpx-card">
      <div className="fp-controls">
        <label className="fp-search">
          <Icon d="M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-4.35-4.35" />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search country or code…" aria-label="Search countries" />
        </label>
        <label className="fp-select">
          <span>Region</span>
          <select value={region} onChange={(e) => setRegion(e.target.value)}>
            <option value="all">All regions</option>
            {regions.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </label>
        <label className="fp-select">
          <span>Tier</span>
          <select value={tier} onChange={(e) => setTier(e.target.value as "all" | TierId)}>
            <option value="all">All tiers</option>
            {TIERS.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
          </select>
        </label>
      </div>
      <div className="fp-meta" aria-live="polite">
        <span><b>{rows.length}</b> of {COUNTRIES.length} countries</span>
        {filtered && <button type="button" onClick={reset}>Clear filters</button>}
      </div>
      <div className="fp-scroll">
        <table className="fp-table">
          <caption className="sr-only">Discount per country. Select a column header to sort.</caption>
          <thead>
            <tr>
              <Th {...th} k="name">Primary Country</Th>
              <Th {...th} k="code">Country Code</Th>
              <Th {...th} k="gdp">GDP Per Capita</Th>
              <Th {...th} k="discount">% Discount</Th>
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.code3}>
                <th scope="row" data-label="Primary country">{c.name}</th>
                <td data-label="Country code">{c.code3}</td>
                <td data-label="GDP per capita">{c.gdpPerCapita != null ? <>{usd.format(c.gdpPerCapita)}<small>{c.year}</small></> : "Not reported"}</td>
                <td data-label="% Discount"><span className="fp-badge" data-tier={c.tier}>{tierById(c.tier).label}</span><small>{discountText(c)}</small></td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <p className="fp-empty">No countries match your search. <button type="button" onClick={reset}>Clear filters</button></p>}
      </div>
      <p className="fp-source">
        Source: <a href={GDP_SOURCE.url} target="_blank" rel="noopener noreferrer">{GDP_SOURCE.name}</a>, {GDP_SOURCE.indicator}. {GDP_SOURCE.note}; downloaded {GDP_SOURCE.fetchedAt}.
      </p>
    </div>
  );
}

/* ---------- breakdown: by plan ---------- */
type Cycle = "monthly" | "yearly";

function Segmented<T extends string>({ label, value, options, onChange, id }: { label: string; value: T; options: { v: T; label: string }[]; onChange: (v: T) => void; id: string }) {
  return (
    <div className="fp2-seg" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button key={o.v} type="button" role="radio" aria-checked={value === o.v} className="fp2-seg-btn" onClick={() => onChange(o.v)}>
          {value === o.v && <motion.span layoutId={`${id}-pill`} className="fp2-seg-pill" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
          <span className="fp2-seg-txt">{o.label}</span>
        </button>
      ))}
    </div>
  );
}

function PlanBreakdown() {
  const uid = useId();
  const [planId, setPlanId] = useState("professional");
  const [cycle, setCycle] = useState<Cycle>("monthly");
  const plan = PLANS.find((p) => p.id === planId)!;
  const isEnterprise = plan.price == null;
  const isFree = plan.price === 0;

  const rows: [string, ReactNode][] = [
    ["Users", plan.users],
    ["Storage", plan.storage],
    ["Scans a month", plan.scans],
    ["Included on every plan", BASE_SET],
    ["Added on this plan", plan.extras.length ? plan.extras.join(", ") : "Nothing extra: the base feature set"],
    ["Taxes", "GST applied where applicable"],
    ["Payment", "UPI, net banking, wallets, EMI or cards in India; card internationally"],
    ["Cancelling", isFree ? "Nothing to cancel: Free costs ₹0" : "Any time; you keep access until the end of your billing period"],
  ];

  return (
    <div className="fp2-plan">
      <div className="fp2-plan-controls">
        <Segmented id={`${uid}-plan`} label="Plan" value={planId} onChange={setPlanId} options={PLANS.map((p) => ({ v: p.id, label: p.name }))} />
        <Segmented id={`${uid}-cycle`} label="Billing cycle" value={cycle} onChange={setCycle} options={[{ v: "monthly", label: "Monthly" }, { v: "yearly", label: "Yearly" }]} />
      </div>

      <div className="fp2-plan-card lpx-card" aria-live="polite">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={`${planId}-${cycle}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25, ease: EASE }}>
            <div className="fp2-plan-head">
              <div>
                <span className="fp2-plan-name">{plan.name}{plan.popular && <em>Most popular</em>}</span>
                <small>{plan.audience}</small>
              </div>
              <div className="fp2-plan-price">
                {isEnterprise ? <b>Custom pricing</b> : <><b>{inr(plan.price!)}</b><span>/ month</span></>}
              </div>
            </div>
            <p className="fp2-plan-note">
              {isEnterprise ? "Enterprise is priced with the sales team. There is no published Enterprise price."
                : isFree ? "Free costs ₹0 a month, monthly or yearly."
                : cycle === "yearly" ? "Yearly billing saves about two months. The exact yearly total is shown at checkout, so it is not quoted here."
                : "Billed every month. Switch to yearly to save about two months."}
            </p>
            <dl className="fp2-rows">
              {rows.map(([k, v]) => (
                <div key={k} className="fp2-row"><dt>{k}</dt><dd>{v}</dd></div>
              ))}
            </dl>
            <div className="fp2-not">
              <Icon d={I.info} size={18} />
              <p><b>Not billed by eCard:</b> AI usage on your own key is billed by the provider you choose, such as Claude, OpenAI or Gemini, and your email provider may have its own plan limits.</p>
            </div>
            <div className="fp2-plan-cta">
              <a className="lpx-btn lpx-btn-primary" href={plan.cta.href}>{plan.cta.label}</a>
              <Link className="lpx-btn lpx-btn-ghost" href="/pricing">Compare All Plans</Link>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

/* ---------- breakdown: by country (draft) ---------- */
function CountryBreakdown() {
  const counts = TIERS.map((t) => ({ t, n: COUNTRIES.filter((c) => c.tier === t.id).length }));
  return (
    <div className="fp2-country">
      {!DISCOUNTS_APPROVED && (
        <div className="fp-notice" role="note">
          <Icon d="M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
          <p><b>Draft policy, rates being finalised.</b> eCard plans to adjust paid plan pricing by country using World Bank GDP per capita. Discount rates for each tier are still to be confirmed; until they are published, ask the team about your country.</p>
        </div>
      )}
      <div className="fp-tiers">
        {counts.map(({ t, n }) => (
          <div key={t.id} className="fp-tier" data-tier={t.id}>
            <span className="fp-badge" data-tier={t.id}>{t.label}</span>
            <b>{t.id === "review" ? "Case by case" : rateText(t)}</b>
            <small>{t.minGdp == null ? "No current GDP data" : t.maxGdp == null ? `GDP per capita ≥ ${usd.format(t.minGdp)}` : t.minGdp === 0 ? `GDP per capita < ${usd.format(t.maxGdp)}` : `${usd.format(t.minGdp)} – ${usd.format(t.maxGdp)}`}</small>
            <small>{n} countries</small>
          </div>
        ))}
      </div>
      <DiscountTable />
      <details className="fp2-rules lpx-card">
        <summary><span>Draft Eligibility Rules And How To Apply</span><Icon d={I.chev} size={18} /></summary>
        <div className="fp2-rules-body">
          <ul className="fp2-rule-list">
            {RULES.map((r) => <li key={r.title}><b>{r.title}.</b> {r.body}</li>)}
          </ul>
          <ol className="fp2-steps">
            {STEPS.map((s) => <li key={s}>{s}</li>)}
          </ol>
          <Link className="lpx-btn lpx-btn-ghost" href="/contact-sales">Ask Sales About Your Country</Link>
        </div>
      </details>
    </div>
  );
}

type Tab = "plan" | "country";
const TABS: { id: Tab; label: string }[] = [{ id: "plan", label: "By Plan" }, { id: "country", label: "By Country" }];

function Breakdown() {
  const uid = useId();
  const [tab, setTab] = useState<Tab>("plan");
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  // Old links to #discounts open the country view.
  useEffect(() => {
    const open = () => {
      if (location.hash !== "#discounts") return;
      requestAnimationFrame(() => {
        setTab("country");
        document.getElementById("breakdown")?.scrollIntoView({ behavior: reduced() ? "auto" : "smooth", block: "start" });
      });
    };
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, []);

  const onKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const j = (i + (e.key === "ArrowRight" ? 1 : -1) + TABS.length) % TABS.length;
    setTab(TABS[j].id); refs.current[j]?.focus();
  };

  return (
    <>
      <div className="fp2-tabs" role="tablist" aria-label="Price breakdown">
        {TABS.map((t, i) => (
          <button key={t.id} ref={(el) => { refs.current[i] = el; }} type="button" role="tab" id={`${uid}-${t.id}-tab`} aria-controls={`${uid}-${t.id}`}
            aria-selected={tab === t.id} tabIndex={tab === t.id ? 0 : -1} className="fp2-tab" onClick={() => setTab(t.id)} onKeyDown={(e) => onKey(e, i)}>
            {tab === t.id && <motion.span layoutId={`${uid}-tab-pill`} className="fp2-tab-pill" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
            <span className="fp2-seg-txt">{t.label}</span>
          </button>
        ))}
      </div>
      {TABS.map((t) => (
        <div key={t.id} role="tabpanel" id={`${uid}-${t.id}`} aria-labelledby={`${uid}-${t.id}-tab`} hidden={tab !== t.id} className="fp2-panel">
          {tab === t.id && (t.id === "plan" ? <PlanBreakdown /> : <CountryBreakdown />)}
        </div>
      ))}
    </>
  );
}

/* ---------- FAQ accordion ---------- */
function Faq({ items }: { items: { q: string; a: string }[] }) {
  const uid = useId();
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="fp2-faq">
      {items.map((f, i) => {
        const on = open === i;
        return (
          <motion.div key={f.q} className="fp2-faq-item lpx-card" data-open={on} {...reveal} transition={{ delay: (i % 5) * 0.04, duration: 0.45, ease: EASE }}>
            <h3>
              <button type="button" id={`${uid}-q${i}`} aria-expanded={on} aria-controls={`${uid}-a${i}`} onClick={() => setOpen(on ? null : i)}>
                <span>{f.q}</span>
                <span className="fp2-faq-chev" aria-hidden="true"><Icon d={I.chev} size={18} /></span>
              </button>
            </h3>
            <AnimatePresence initial={false}>
              {on && (
                <motion.div id={`${uid}-a${i}`} role="region" aria-labelledby={`${uid}-q${i}`} className="fp2-faq-a"
                  initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3, ease: EASE }}>
                  <p>{f.a}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        );
      })}
    </div>
  );
}

/* ---------- page ---------- */
export function FairPriceContent({ crumbs, faqs }: { crumbs: { title: string; href: string }[]; faqs: { q: string; a: string }[] }) {
  const hero = useRef<HTMLElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: hero, offset: ["start start", "end start"] });
  const slow = useTransform(scrollYProgress, [0, 1], [0, 90]);
  const fast = useTransform(scrollYProgress, [0, 1], [0, -160]);
  const tilt = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || !card.current || reduced()) return;
    const r = card.current.getBoundingClientRect();
    card.current.style.setProperty("--ry", `${(((e.clientX - r.left) / r.width) - 0.5) * 8}deg`);
    card.current.style.setProperty("--rx", `${-(((e.clientY - r.top) / r.height) - 0.5) * 6}deg`);
  };
  const untilt = () => { card.current?.style.setProperty("--ry", "0deg"); card.current?.style.setProperty("--rx", "0deg"); };

  const pro = PLANS.find((p) => p.id === "professional")!;
  const receipt: [string, string][] = [
    [`${pro.name} plan`, `${inr(pro.price!)} / month`],
    ["Billing", "Monthly, or yearly to save about two months"],
    ["Taxes", "GST applied where applicable"],
    ["Trial", "14 days, no card needed"],
    ["AI usage on your own key", "Billed by your AI provider"],
    ["Cancelling", "Any time, access until period ends"],
  ];

  return (
    <MotionConfig reducedMotion="user">
      <div className="ek fp-page fp2" data-no-typing="">
        {/* 1. Hero */}
        <section className="pp-hero fp-hero" ref={hero}>
          <div className="pp-grid-bg" aria-hidden="true" />
          <div className="fp-plane" aria-hidden="true" />
          <motion.div className="pp-par" style={{ y: slow }} aria-hidden="true"><div className="pp-orb pp-orb-a" /></motion.div>
          <motion.div className="pp-par" style={{ y: fast }} aria-hidden="true"><div className="pp-orb pp-orb-b" /></motion.div>
          <div className="lpx-container fp-hero-grid">
            <div>
              <nav className="pp-crumbs" aria-label="Breadcrumb">
                {crumbs.map((c, i) => (
                  <span key={c.href} className="pp-crumb">
                    {i < crumbs.length - 1 ? <><Link href={c.href}>{c.title}</Link><span aria-hidden="true">/</span></> : <span aria-current="page">{c.title}</span>}
                  </span>
                ))}
              </nav>
              <motion.span className="lpx-eyebrow" {...reveal} transition={{ duration: 0.45, ease: EASE }}>Fair Price Guarantee</motion.span>
              <h1 className="pp-title">Transparent Pricing, <span className="lpx-grad-text">Built For Every Team.</span></h1>
              <motion.p className="pp-lead" {...reveal} transition={{ delay: 0.12, duration: 0.5, ease: EASE }}>
                Every eCard plan price is published in INR. Start on the ₹0 Free plan or a 14-day Professional trial with no card,
                pay monthly or yearly, and cancel any time while keeping access until your billing period ends.
              </motion.p>
              <motion.div className="pp-hero-actions" {...reveal} transition={{ delay: 0.18, duration: 0.5, ease: EASE }}>
                <Link className="lpx-btn lpx-btn-primary" href="/pricing">Compare Plans</Link>
                <Link className="lpx-btn lpx-btn-ghost" href="/ama">Ask A Pricing Question</Link>
              </motion.div>
            </div>

            <div ref={card} className="fp-snapshot-tilt" onPointerMove={tilt} onPointerLeave={untilt}>
              <motion.aside className="fp-snapshot fp2-receipt" aria-label="What a Professional plan costs"
                initial={{ opacity: 0, y: 30, rotateX: 10 }} animate={{ opacity: 1, y: 0, rotateX: 0 }} transition={{ delay: 0.2, duration: 0.8, ease: EASE }}>
                <div className="fp-snapshot-head">
                  <span className="fp-snapshot-dot" aria-hidden="true" />
                  <b>Your Price, Line By Line</b>
                  <small>sample: {pro.name}</small>
                </div>
                <ul className="fp2-receipt-lines">
                  {receipt.map(([k, v], i) => (
                    <motion.li key={k} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.45 + i * 0.09, duration: 0.45, ease: EASE }}>
                      <span>{k}</span><b>{v}</b>
                    </motion.li>
                  ))}
                </ul>
                <p className="fp-snapshot-foot">Exact totals, including GST and any yearly saving, are shown at checkout.</p>
              </motion.aside>
            </div>
          </div>
        </section>

        {/* 2. Commitments */}
        <section className="lpx-section">
          <div className="lpx-container">
            <Heading eyebrow="Our Pricing Commitments" title="Four Promises Behind Every Plan." lead="What you can count on today, taken straight from eCard's published plans and billing terms." />
            <div className="pp-cards fp2-commit" data-cols={4}>
              {COMMITMENTS.map((c, i) => (
                <motion.div key={c.title} className="pp-card pp-glass lpx-card fp2-commit-card" {...reveal} transition={{ delay: i * 0.07, duration: 0.5, ease: EASE }}>
                  <span className="pp-card-icon"><Icon d={c.icon} /></span>
                  <h3>{c.title}</h3>
                  <p>{c.body}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* 3. Interactive breakdown */}
        <section className="lpx-section fp-anchor" id="breakdown">
          <div className="lpx-container">
            <Heading eyebrow="Price Breakdown" title="See Exactly What You Pay." lead="Pick a plan and billing cycle to see what is included and what is billed elsewhere, or check the draft country-based pricing." />
            <span id="discounts" className="fp2-anchor" aria-hidden="true" />
            <Breakdown />
          </div>
        </section>

        {/* 4. FAQ */}
        <section className="lpx-section">
          <div className="lpx-container">
            <Heading eyebrow="Fair Price FAQ" title="Billing Questions, Answered." />
            <Faq items={faqs} />
          </div>
        </section>

        {/* 5. Closing CTA */}
        <section className="lpx-section">
          <div className="lpx-container">
            <motion.div className="pp-cta" {...reveal} transition={{ duration: 0.5, ease: EASE }}>
              <div>
                <h2>Still Have A Pricing Question?</h2>
                <p>Compare every plan side by side, or ask the eCard team directly.</p>
              </div>
              <div className="pp-cta-actions">
                <Link className="lpx-btn lpx-btn-primary" href="/pricing">Compare Plans</Link>
                <Link className="lpx-btn lpx-btn-ghost" href="/ama">Ask A Pricing Question</Link>
              </div>
            </motion.div>
          </div>
        </section>
      </div>
    </MotionConfig>
  );
}

