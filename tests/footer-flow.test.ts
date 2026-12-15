import { test } from "node:test";
import assert from "node:assert/strict";
import { flowColumns, type FlowGroup } from "../src/lib/footer-flow";

// Heights as in the footer: heading 40px, link 21px, button 40px, group gap 36px.
const group = (n: number, button = false): FlowGroup => ({ head: 40, links: Array(n).fill(21), button: button ? 40 : 0 });
const groups = [9, 3, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 11, 8, 8, 5].map((n, i) => group(n, i % 3 === 0));
const base = [820, 0, 0, 0, 0, 420];

test("footer flow keeps order, splits safely and levels the columns", () => {
  const columns = flowColumns(groups, base, 36);
  const segments = columns.flat();
  // Every link appears once, in reading order.
  const seen = segments.flatMap((s) => Array.from({ length: s.to - s.from }, (_, k) => `${s.group}:${s.from + k}`));
  assert.deepEqual(seen, groups.flatMap((g, i) => g.links.map((_, k) => `${i}:${k}`)));
  for (const s of segments) {
    const g = groups[s.group];
    if (s.head && s.to < g.links.length) assert.ok(s.to - s.from >= 3, "heading keeps 3 links");
    if (!s.head && g.button && s.to === g.links.length) assert.ok(s.to - s.from >= 2, "button keeps 2 links");
  }
  const heights = columns.map((col, c) => col.reduce((h, s, i) => {
    const g = groups[s.group];
    return h + (s.head && (i > 0 || base[c] > 0) ? 36 : 0) + (s.head ? g.head : 0) + (s.to - s.from) * 21 + (s.to === g.links.length ? g.button : 0);
  }, base[c]));
  assert.ok(Math.max(...heights) - Math.min(...heights) <= 100, `column heights ${heights.join(", ")}`);
});
