import { test } from "node:test";
import assert from "node:assert/strict";
import { CAMPAIGNS } from "../src/content/campaigns";
import { getPage } from "../src/content/registry";
import { activeCampaigns, businessDay, currentDeals, dealStatus } from "../src/lib/offers";

const show = (day: string) => {
  const d = currentDeals(day);
  const of = (s: string) => d.filter((x) => x.status === s).map((x) => x.title);
  return { live: of("live"), upcoming: of("upcoming") };
};

test("footer deals by date: live first, then the next three upcoming", () => {
  const matrix: [string, string[], string[]][] = [
    ["2026-12-13", [], ["Christmas", "Boxing Day", "Year-End Clearance"]],
    ["2026-12-14", ["Christmas"], ["Boxing Day", "Year-End Clearance", "New Year"]],
    ["2026-12-25", ["Christmas"], ["Boxing Day", "Year-End Clearance", "New Year"]],
    ["2026-12-26", ["Christmas", "Boxing Day"], ["Year-End Clearance", "New Year", "Valentine's Day"]],
    ...["2026-12-27", "2026-12-28", "2026-12-30", "2026-12-31"].map((d): [string, string[], string[]] => [d, ["Year-End Clearance", "New Year"], ["Valentine's Day", "Easter", "World Productivity Day"]]),
    ["2027-01-01", ["New Year"], ["Valentine's Day", "Easter", "World Productivity Day"]],
    ["2027-01-10", ["New Year"], ["Valentine's Day", "Easter", "World Productivity Day"]],
    ["2027-01-11", [], ["Valentine's Day", "Easter", "World Productivity Day"]],
    ["2027-12-20", ["Christmas"], ["Boxing Day", "Year-End Clearance", "New Year"]],
    ["2028-01-10", ["New Year"], []],
    ["2028-01-11", [], []],
  ];
  for (const [day, live, upcoming] of matrix) assert.deepEqual(show(day), { live, upcoming }, day);
  assert.deepEqual(currentDeals("2026-12-20", []), []);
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

test("every deal has real dates in order and matches its page", () => {
  for (const c of CAMPAIGNS) {
    for (const d of [c.startDate, c.endDate]) assert.equal(new Date(`${d}T00:00:00Z`).toISOString().slice(0, 10), d, c.title);
    assert.ok(c.startDate <= c.endDate, c.title);
    assert.equal(getPage(c.slug)?.title, c.title);
  }
});

test("an unpublished deal is never announced as an offer", () => {
  assert.deepEqual(activeCampaigns(new Date("2026-12-31T12:00:00Z")), []);
  assert.deepEqual(activeCampaigns(new Date("2026-12-20T12:00:00Z")).map((c) => c.title), ["Christmas"]);
});
