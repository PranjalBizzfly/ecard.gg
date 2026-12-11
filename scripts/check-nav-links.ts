import { ALL_PAGES, PREV_TO_NEW } from "@/content/registry";
import { NAV } from "@/components/nav";

const ok = new Set([...ALL_PAGES.map((p) => "/" + p.slug), "/pricing", "/our-other-products", "/ecard", "/"]);
for (const g of NAV) for (const i of [...g.items, g.footer]) if (i && !ok.has(i.href)) console.log("NAV MISSING", i.href);
console.log("scan slug:", ALL_PAGES.find((p) => p.title === "AI Card Scanning")?.slug, "| old short URL redirects to:", PREV_TO_NEW.get("ai-card-scanning"));
console.log("pages:", ALL_PAGES.length);
if (process.argv.includes("--tree")) {
  const g = new Map<string, Map<string, number>>();
  for (const p of ALL_PAGES) {
    const first = p.slug.split("/")[0] || "(home)";
    const m = g.get(p.category) ?? new Map<string, number>();
    m.set(first, (m.get(first) ?? 0) + 1); g.set(p.category, m);
  }
  for (const [c, m] of g) console.log(c.padEnd(15), [...m].map(([k, v]) => `${k}(${v})`).join(" "));
}
