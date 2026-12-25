import { test } from "node:test";
import assert from "node:assert/strict";
import { DEMO_BADGES, cleanBadges, cleanMetrics, demoMetrics, resolveTrust, trustData } from "../src/content/trust";
import { verifiedAwards } from "../src/content/recognition";
import { DIRECTORY } from "../src/content/integrations-directory";

const demo = { metrics: demoMetrics(26), badges: DEMO_BADGES };

test("with no live data the band shows the published facts and the seven target platforms", () => {
  const d = trustData(DIRECTORY.length);
  assert.deepEqual(d.metrics.map((m) => [m.value, m.suffix ?? "", m.label]), [
    [5, "", "AI models"], [3, "", "WhatsApp languages"], [DIRECTORY.length, "", "Integrations"],
    [50, "", "Free scans"], [14, "-day", "Professional trial"], [5, "", "Workspace roles"],
  ]);
  assert.deepEqual(d.badges.map((b) => b.platform), ["G2", "Capterra", "GetApp", "Software Advice", "Clutch", "GoodFirms", "DesignRush"]);
  // Targets never carry a rating, title or year: they are not awards.
  for (const b of d.badges) assert.ok(b.status === "target" && !b.rating && !b.title && !b.year, b.platform);
  assert.deepEqual(d.source, { metrics: "demo", badges: verifiedAwards.length ? "live" : "demo" });
});

test("live entries replace the demo list, one list at a time", () => {
  const award = { platform: "G2", title: "High Performer", year: 2026, proofUrl: "https://www.g2.com/products/ecard", rating: { value: 4.7, scale: 5, count: 40 } };
  const d = resolveTrust({ badges: [award] }, demo);
  assert.equal(d.source.badges, "live");
  assert.equal(d.source.metrics, "demo");
  assert.deepEqual(d.badges.map((b) => [b.status, b.title, b.rating?.value]), [["verified", "High Performer", 4.7]]);
  const m = resolveTrust({ metrics: [{ id: "x", value: 1200, label: "Teams" }] }, demo);
  assert.deepEqual([m.source.metrics, m.metrics.length, m.metrics[0].value], ["live", 1, 1200]);
});

test("unverifiable or malformed live entries are dropped, falling back to demo", () => {
  assert.deepEqual(cleanBadges([
    { platform: "G2", title: "Leader", year: 2026 }, // no proof link
    { platform: "G2", title: "Leader", year: 2026, proofUrl: "http://g2.com/x" }, // not https
    { platform: "G2", title: "Leader", year: 2028, proofUrl: "https://g2.com/x" }, // after the latest accepted year
    { platform: "", title: "Leader", year: 2026, proofUrl: "https://g2.com/x" }, // no issuer
  ], 2027), []);
  // A rating outside its scale is left off; the award stays.
  const [b] = cleanBadges([{ platform: "Capterra", title: "Best Value", year: 2026, proofUrl: "https://capterra.com/x", rating: { value: 7, scale: 5 } }]);
  assert.equal(b.rating, undefined);
  assert.deepEqual(cleanMetrics([{ value: Number.NaN, label: "x" }, { value: -1, label: "y" }, { value: 3 }, "nope"]), []);
  assert.equal(resolveTrust({ metrics: "nope", badges: null }, demo).source.metrics, "demo");
});
