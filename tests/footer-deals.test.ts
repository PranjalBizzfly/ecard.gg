import { test } from "node:test";
import assert from "node:assert/strict";
import { DEALS_HUB_SLUG, OFFERS } from "../src/content/offers";
import { ALL_PAGES, getPage, trail } from "../src/content/registry";
import { ALL_DEALS, activeCampaigns, businessDay, currentDeals, datedOffers, dealStatus, offerPath } from "../src/lib/offers";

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
