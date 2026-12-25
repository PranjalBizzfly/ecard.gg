/* Verifies the rendered footers against a live server:
   npx tsx scripts/check-footer.mts http://localhost:3100
   1. The site footer (on /) links every corporate-architecture page.
   2. The /ecard landing footer draws every link in LANDING_FOOTER (src/content/site.ts), each answering 200,
      and it is the only footer in that page's HTML (the layout leaves the default one out).
   3. Icon rows and bottom bars: both footers draw the same icon row from FOOTER_SOCIAL (src/content/site.ts),
      ending in the "Email us" mailto: button, with no YouTube; API Integration is a Developer Sites link
      (once) and in neither bottom bar. */
import { PLAN } from "../src/content/plan";
import { FOOTER_SOCIAL, LANDING_FOOTER } from "../src/content/site";
import { resolveItem } from "../src/content/registry";

const NEW_GROUPS = ["aboutus", "offerings", "customers", "library", "business", "corporate", "trust", "engagement", "helpdesk",
  "contacts", "legalhub", "customerSites", "businessSites", "developerSites", "corporateSites", "reportingSites", "deals"] as const;

const base = process.argv[2] ?? "http://localhost:3000";
const footerOf = (html: string) => html.slice(html.lastIndexOf("<footer"));
const hrefsIn = (html: string) => new Set([...html.matchAll(/href="(\/[^"#?]*)"/g)].map((m) => m[1]));
let failed = 0;

// 1. Site footer
const hrefs = hrefsIn(footerOf(await (await fetch(base + "/")).text()));
// PLAN lists legacy route keys; the footer links each page at its current URL.
const expected = NEW_GROUPS.flatMap((k) => PLAN[k].map(([s]) => `/${resolveItem([s, ""])[0]}`));
// The footer lists only live and upcoming offers; every offer page is linked from the Deals & Offers hub.
const hub = await (await fetch(base + "/pricing/deals_and_offers")).text();
hrefs.add("/pricing/deals_and_offers");
for (const m of hub.matchAll(/href="(\/pricing\/deals_and_offers\/[^"#?]*)"/g)) hrefs.add(m[1]);
const missing = expected.filter((p) => !hrefs.has(p));
console.log(`Site footer: ${expected.length} architecture pages, ${expected.length - missing.length} linked, ${hrefs.size} links in all.`);
missing.forEach((m) => console.log("MISSING", m));
failed += missing.length;

// 2. Landing footer
const landing = await (await fetch(base + "/ecard")).text();
const footers = landing.match(/<footer\b[^>]*class="[^"]*site-footer[^"]*"/g) ?? [];
const lp = landing.slice(landing.indexOf('class="site-footer lp-foot"'));
const lpHrefs = hrefsIn(lp);
const want = LANDING_FOOTER.columns.flatMap((c) => c.links.map(([slug, label]) => ({ label: `${c.title} > ${label}`, url: `/${resolveItem([slug, ""])[0]}` })));
for (const w of want) {
  if (!lpHrefs.has(w.url)) { console.log("LANDING MISSING", w.label, w.url); failed++; continue; }
  const status = (await fetch(base + w.url, { redirect: "manual" })).status;
  if (status !== 200) { console.log("LANDING BROKEN", status, w.label, w.url); failed++; }
}
if (footers.length !== 1 || !/class="site-footer lp-foot"/.test(footers[0] ?? "")) { console.log("LANDING FOOTERS", footers.length, "footers in /ecard HTML, want only the landing one"); failed++; }
console.log(`Landing footer: ${want.length} column links, ${footers.length} footer in the HTML.`);

// 3. Social rows and bottom bars.
const site = footerOf(await (await fetch(base + "/")).text());
const rowOf = (html: string) => { const i = html.indexOf('class="foot-social"'); return html.slice(i, html.indexOf("</ul>", i)); };
const barOf = (html: string) => { const i = html.indexOf('class="fb-links"'); return html.slice(i, html.indexOf("</div>", i)); };
const devOf = (html: string) => { const i = html.indexOf(">Developer Sites<"); return i < 0 ? "" : html.slice(i, html.indexOf("</nav>", i)); };
const mailBtn = /data-net="email"><a href="mailto:[^"@]+@[^"]+" aria-label="Email us" title="Email us"/;
for (const [name, ok] of [
  ["Site footer social row has the Email us mailto: button", mailBtn.test(rowOf(site))],
  ["Both footers draw the same icons, in FOOTER_SOCIAL order", [site, lp].every((h) => [...rowOf(h).matchAll(/data-net="([^"]+)"/g)].map((m) => m[1]).join() === FOOTER_SOCIAL.map((s) => s.name.toLowerCase()).join())],
  ["Site footer bottom bar has no API Integration", !barOf(site).includes(">API Integration<")],
  ["Site footer Developer Sites has API Integration once", (devOf(site).match(/>API Integration</g) ?? []).length === 1 && (site.match(/>API Integration</g) ?? []).length === 1],
  ["Landing footer social row has the Email us mailto: button", mailBtn.test(rowOf(lp))],
  ["Neither footer shows a YouTube icon", !/youtube/i.test(rowOf(site) + rowOf(lp))],
  ["Landing footer bottom bar has no API Integration", !barOf(lp).includes(">API Integration<")],
] as const) { console.log(ok ? "ok  " : "FAIL", name); if (!ok) failed++; }

process.exit(failed ? 1 : 0);
