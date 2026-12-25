import { test } from "node:test";
import assert from "node:assert/strict";
import { ALWAYS_ON, DEALS_HUB_SLUG, OFFERS, applyOverrides, cleanOverrides } from "../src/content/offers";
import { ALL_PAGES, getPage, resolveItem, trail } from "../src/content/registry";
import { FOOTER_SOCIAL, LANDING_FOOTER, SITE } from "../src/content/site";
import { ALL_DEALS, activeCampaigns, businessDay, currentDeals, datedOffers, dealStatus, offerHighlight, offerPath } from "../src/lib/offers";

const show = (day: string) => {
  const d = currentDeals(day);
  const of = (s: string) => d.filter((x) => x.status === s).map((x) => x.title);
  return { live: of("live"), upcoming: of("upcoming") };
};

test("footer offers by date: up to two live, then the next three upcoming", () => {
  const matrix: [string, string[], string[]][] = [
    ["2026-12-13", [], ["Christmas Offer", "Boxing Day Offer", "Year-End Offer"]],
    ["2026-12-24", ["Christmas Offer"], ["Boxing Day Offer", "Year-End Offer", "New Year Offer"]],
    ["2026-12-26", ["Christmas Offer", "Boxing Day Offer"], ["Year-End Offer", "New Year Offer", "Valentine's Day Offer"]],
    ...["2026-12-27", "2026-12-31"].map((d): [string, string[], string[]] => [d, ["Year-End Offer", "New Year Offer"], ["Valentine's Day Offer", "Easter Offer"]]),
    ["2027-01-10", ["New Year Offer"], ["Valentine's Day Offer", "Easter Offer"]],
    ["2027-02-14", ["Valentine's Day Offer"], ["Easter Offer"]],
    ["2027-03-30", [], []],
  ];
  for (const [day, live, upcoming] of matrix) assert.deepEqual(show(day), { live, upcoming }, day);
  assert.deepEqual(currentDeals("2026-12-20", []), []);
});

test("the hub lists every live and upcoming offer once, live first, and drops expired ones", () => {
  const on24 = datedOffers("2026-12-24");
  assert.deepEqual(on24.map((o) => [o.slug, o.status]), [
    ["christmas_offer", "live"], ["boxing_day_offer", "upcoming"], ["year_end_offer", "upcoming"],
    ["new_year_offer", "upcoming"], ["valentines_day_offer", "upcoming"], ["easter_offer", "upcoming"],
  ]);
  assert.equal(new Set(on24.map((o) => o.slug)).size, on24.length);
  assert.ok(!datedOffers("2026-12-27").some((o) => o.slug === "christmas_offer"));
});

test("the day changes at midnight in India, whatever the visitor's time zone", () => {
  assert.equal(businessDay(new Date("2026-12-26T18:29:59Z")), "2026-12-26");
  assert.equal(businessDay(new Date("2026-12-26T18:30:00Z")), "2026-12-27");
  assert.equal(businessDay(new Date("2026-12-31T18:30:00Z")), "2027-01-01");
});

test("both dates are inclusive", () => {
  const d = { startDate: "2026-12-14", endDate: "2026-12-26" };
  assert.deepEqual(["2026-12-13", "2026-12-14", "2026-12-26", "2026-12-27"].map((t) => dealStatus(d, t)), ["upcoming", "live", "live", "expired"]);
});

test("every offer has real dates, a unique snake_case slug and its own page under Pricing", () => {
  assert.equal(ALL_DEALS, "/pricing/deals_and_offers");
  assert.equal(new Set(OFFERS.map((o) => o.slug)).size, OFFERS.length);
  for (const o of OFFERS) {
    for (const d of [o.startDate, o.endDate]) assert.equal(new Date(`${d}T00:00:00Z`).toISOString().slice(0, 10), d, o.title);
    assert.ok(o.startDate <= o.endDate, o.title);
    assert.match(o.slug, /^[a-z0-9]+(_[a-z0-9]+)*$/, o.slug);
    assert.equal(offerPath(o), `/pricing/deals_and_offers/${o.slug}`);
    const page = getPage(`${DEALS_HUB_SLUG}/${o.slug}`);
    assert.equal(page?.title, o.title);
    assert.deepEqual(trail(page!.slug).map((c) => c.title), ["Home", "Pricing", "Deals & Offers", o.title]);
    assert.ok(o.perks.length >= 3 && o.steps.length >= 3 && o.faqs.length >= 2, o.title);
  }
});

test("retired deal pages are gone", () => {
  assert.ok(!ALL_PAGES.some((p) => p.slug.startsWith("deals/")));
  for (const t of ["Black Friday", "Cyber Monday", "11.11 Singles' Day", "Halloween", "Secret Deal"]) assert.ok(!ALL_PAGES.some((p) => p.title === t), t);
});

test("an unpublished offer is never announced in the popup", () => {
  assert.deepEqual(activeCampaigns(new Date("2026-12-31T12:00:00Z")), []);
  assert.deepEqual(activeCampaigns(new Date("2026-12-24T12:00:00Z")).map((c) => c.title), ["Christmas Offer"]);
});

test("landing footer: brand column + Product, Company, Resources, Legal & Deals, every link a live page, none repeated", () => {
  assert.deepEqual(LANDING_FOOTER.columns.map((c) => c.title), ["Product", "Company", "Resources", "Legal & Deals"]);
  const all = LANDING_FOOTER.columns.flatMap((c) => c.links.map(([slug, label]) => ({ col: c.title, label, url: resolveItem([slug, ""])[0] })));
  for (const l of all) assert.ok(getPage(l.url), `${l.col} > ${l.label}: no page at /${l.url}`);
  assert.equal(new Set(all.map((l) => l.url)).size, all.length, "a page is linked twice");
  const labels = (t: string) => all.filter((l) => l.col === t).map((l) => l.label);
  assert.deepEqual(labels("Company"), ["About eCard", "Customers", "Recognition", "Contact", "Ask Me Anything"]);
  for (const w of ["How It Works", "Use Cases", "Integrations", "API Integration", "FAQ", "Blog"]) assert.ok(labels("Resources").includes(w), w);
  assert.deepEqual(labels("Legal & Deals"), ["Privacy Policy", "Terms of Service", "Cookie Policy", "Fair Price Guarantee", "Deals & Offers"]);
  assert.ok(all.some((l) => l.label === "Deals & Offers" && `/${l.url}` === ALL_DEALS && l.url === DEALS_HUB_SLUG));
});

test("live offer updates: only known slugs, approved-looking codes and short text are applied", () => {
  const o = cleanOverrides([
    { slug: "christmas_offer", code: "xmas-26", discount: "20% off yearly" },
    { slug: "black_friday", code: "BF50" }, // no such offer
    { slug: "new_year_offer", code: "no spaces!" }, // bad code, nothing else: dropped
    { slug: "easter_offer", summary: "x".repeat(201) }, // too long: dropped
    "nope",
  ]);
  assert.deepEqual(o, [{ slug: "christmas_offer", code: "XMAS-26", discount: "20% off yearly" }]);
  const merged = applyOverrides(OFFERS, o);
  assert.equal(merged.find((x) => x.slug === "christmas_offer")?.code, "XMAS-26");
  assert.equal(offerHighlight(merged.find((x) => x.slug === "christmas_offer")!).value, "20% off yearly");
  // Without live data the standard offers are unchanged and carry no code or discount.
  assert.equal(applyOverrides(OFFERS, cleanOverrides(undefined)), OFFERS);
  for (const x of OFFERS) assert.ok(!x.code && !x.discount, x.title);
  assert.deepEqual(offerHighlight(OFFERS[0]), { value: OFFERS[0].perks[0].value, label: OFFERS[0].perks[0].front });
});

test("always-on savings each link to a real pricing page", () => {
  assert.deepEqual(ALWAYS_ON.map((a) => a.id), ["free", "trial", "yearly", "fair"]);
  for (const a of ALWAYS_ON) assert.ok(getPage(resolveItem([a.page, ""])[0]), a.page);
});

test("footer icon row (both footers): the profiles, then Email us (mailto:) in YouTube's place", () => {
  assert.deepEqual(FOOTER_SOCIAL.map((s) => s.name), ["Facebook", "Instagram", "LinkedIn", "X", "Email"]);
  assert.equal(FOOTER_SOCIAL.at(-1)?.href, `mailto:${SITE.salesEmail}`);
});
