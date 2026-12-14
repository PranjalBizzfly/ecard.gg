import { test } from "node:test";
import assert from "node:assert/strict";
import { makeDemoHandler } from "../src/lib/demo-handler";
import { dateRange, isBookable, validateDemoField } from "../src/lib/demo-validation";
import { formatIn, zonedToUtc } from "../src/lib/tz";
import { allZones, searchZones } from "../src/lib/zones";
import { currencyFor, detectCountry, money } from "../src/lib/currency";
import { activeCampaigns, campaignEnd } from "../src/lib/offers";
import { CAMPAIGNS } from "../src/content/campaigns";

const NOW = new Date("2026-12-14T12:00:00Z"); // Monday in India
const logger = { warn() {}, error() {}, info() {} };
const VALID = { name: "Asha Rao", email: "asha@example.com", country: "IN", phone: "9876543210", company: "", notes: "", date: "2026-12-19", time: "10:00", timeZone: "America/New_York" };

function demo(status: number, url = "https://sf.test") {
  const bodies: Record<string, string>[] = [];
  const fetchFn = (async (_u: string, init: RequestInit) => { bodies.push(JSON.parse(init.body as string)); return new Response("{}", { status }); }) as unknown as typeof fetch;
  const h = makeDemoHandler({ fetch: fetchFn, env: { SALESFORGE_INBOUND_URL: url }, delaysMs: [1], logger }, () => NOW);
  return { bodies, send: (body: object) => h(new Request("http://x/api/demo", { method: "POST", body: JSON.stringify(body) })) };
}

test("dates: tomorrow to 45 days ahead, Monday to Saturday, judged in business time", () => {
  assert.deepEqual(dateRange(NOW), { min: "2026-12-15", max: "2027-01-28" });
  assert.equal(isBookable("2026-12-14", NOW), false); // today
  assert.equal(isBookable("2026-12-13", NOW), false); // past
  assert.equal(isBookable("2026-12-19", NOW), true); // Saturday
  assert.equal(isBookable("2026-12-20", NOW), false); // Sunday
  assert.equal(isBookable("2027-01-29", NOW), false); // too far
  assert.equal(isBookable("2027-02-30", NOW), false); // not a date
  // 20:00 UTC is already the 15th in India.
  assert.equal(dateRange(new Date("2026-12-14T20:00:00Z")).min, "2026-12-16");
});

test("conversion follows daylight saving for the chosen date", () => {
  assert.equal(zonedToUtc("2026-12-19", "10:00", "Asia/Kolkata").toISOString(), "2026-12-19T04:30:00.000Z");
  assert.equal(formatIn(zonedToUtc("2026-01-15", "17:00", "Asia/Kolkata"), "America/New_York"), "6:30 AM");
  assert.equal(formatIn(zonedToUtc("2026-07-15", "17:00", "Asia/Kolkata"), "America/New_York"), "7:30 AM");
});

test("field rules", () => {
  assert.match(validateDemoField("email", "a@gmial.com", {})!, /Did you mean a@gmail\.com/);
  assert.match(validateDemoField("email", "a@mailinator.com", {})!, /temporary/);
  assert.ok(validateDemoField("name", "aaaaa", {}));
  assert.ok(validateDemoField("notes", "see www.spam.com", {}));
  assert.ok(validateDemoField("notes", "<b>hi</b>", {}));
  assert.equal(validateDemoField("notes", "We scan about 200 cards a month.", {}), undefined);
  assert.ok(validateDemoField("time", "09:13", {}));
  assert.ok(validateDemoField("timeZone", "Mars/Base", {}));
});

test("booking is confirmed only when delivered, with both times sent", async () => {
  const ok = demo(201);
  const res = await ok.send(VALID);
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.match(data.business, /Dec 19, 2026.*10:00 AM \(Asia\/Kolkata\)/);
  assert.match(data.visitor, /Dec 18, 2026.*11:30 PM \(America\/New_York\)/);
  assert.equal(ok.bodies[0].visitor_slot, "2026-12-18 23:30");
  assert.equal(ok.bodies[0].business_slot, "2026-12-19 10:00");
  assert.equal(ok.bodies[0].visitor_timezone, "America/New_York");
  assert.equal((await demo(500).send(VALID)).status, 502);
  assert.equal((await demo(201, "").send(VALID)).status, 502);
  assert.equal((await ok.send({ ...VALID, date: "2026-12-14" })).status, 422);
});

test("time zone search: code, city, abbreviation, offset", () => {
  const zones = allZones(new Date("2026-12-19T12:00:00Z"));
  assert.ok(searchZones(zones, "IN").every((z) => z.iso === "IN"));
  assert.ok(searchZones(zones, "new york").some((z) => z.zone === "America/New_York"));
  assert.ok(searchZones(zones, "EST").some((z) => z.zone === "America/New_York"));
  assert.ok(searchZones(zones, "+5:30").some((z) => z.city === "Kolkata"));
  assert.equal(zones.find((z) => z.zone === "America/New_York")!.label, "United States - New York · EST, UTC-5");
});

test("country detection order and currency", () => {
  assert.deepEqual(detectCountry("GB", "Asia/Kolkata", ["en-US"]), { country: "GB", source: "your connection" });
  assert.deepEqual(detectCountry(null, "Asia/Kolkata", ["en-US"]), { country: "IN", source: "your time zone" });
  assert.deepEqual(detectCountry(null, undefined, ["en-IN"]), { country: "IN", source: "your language setting" });
  assert.deepEqual(detectCountry(null, undefined, ["en"]), { country: null, source: "default" });
  assert.deepEqual(["IN", "US", "AE", "GB", "DE", "BR", null].map(currencyFor), ["INR", "USD", "AED", "GBP", "EUR", "USD", "USD"]);
  assert.equal(money(2999, "INR"), "₹2,999");
});

test("offers show only when published and inside their dates", () => {
  const c = { ...CAMPAIGNS[0], published: true };
  assert.equal(activeCampaigns(NOW, [c]).length, 1);
  assert.equal(activeCampaigns(new Date("2026-12-27T00:00:00+05:30"), [c]).length, 0);
  assert.equal(activeCampaigns(NOW, [{ ...c, published: false }]).length, 0);
  assert.equal(campaignEnd(c).toISOString(), "2026-12-26T18:30:00.000Z");
});
