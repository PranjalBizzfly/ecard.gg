import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { answerQuestion, parseKnowledgeBase, plain, safeHref } from "../src/lib/ama-kb-search";
import { AMA_KB_FALLBACK, AMA_SUGGESTIONS } from "../src/content/ama-kb";
import { PLANS, SITE } from "../src/content/site";

const md = readFileSync("public/docs/ama-knowledge-base.md", "utf8");
const kb = parseKnowledgeBase(md);
const ask = (q: string) => answerQuestion(kb, q);

test("the knowledge base document exists, is complete and matches the site's plans", () => {
  assert.ok(md.length > 50_000, "document is not empty");
  for (const n of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]) assert.match(md, new RegExp(`^## ${n}\\. `, "m"), `section ${n}`);
  for (const p of PLANS) assert.ok(md.includes(`| ${p.name}`), `plan ${p.name} in the price table`);
  assert.ok(md.includes(SITE.salesEmail));
  assert.ok(md.includes("Rate To Be Confirmed") || !md.includes("% off"), "no unapproved discount percentages");
});

test("the fallback reply and the synonyms map are read from the document", () => {
  assert.equal(kb.fallback, AMA_KB_FALLBACK);
  assert.ok(kb.synonyms.length >= 20);
  assert.ok(kb.chunks.length > 300);
});

test("casual and technical questions find the right answer", () => {
  const cases: [string, RegExp][] = [
    ["how much does it cost?", /₹299/],
    ["price", /₹999/],
    ["is it free", /₹0/],
    ["free trial?", /14-day Professional trial/],
    ["do i need a credit card", /no card|No\./i],
    ["can I pay with UPI", /UPI/],
    ["refund policy", /not published/i],
    ["cancel subscription", /keep access/i],
    ["which ai models", /Claude/],
    ["is there a mobile app", /phone browser/],
    ["how to connect telegram", /one-time code/],
    ["api docs", /no public API reference/i],
    ["google contacts sync", /Starter/],
    ["roles and permissions", /Scan-only guest/],
    ["is eCard SOC 2 certified?", /No certifications/],
    ["phone number", /does not list a support phone number/],
    ["book a demo", /book-a-demo/],
    ["forgot password", /forgot-password/],
    ["white label", /Business/],
    ["what is ecard", /visiting-card CRM/],
  ];
  for (const [q, re] of cases) {
    const a = ask(q);
    assert.ok(a.matched, `matched: ${q}`);
    assert.match(a.answer, re, q);
  }
});

test("questions the document does not cover get the fallback, never a guess", () => {
  for (const q of ["what's the weather in delhi", "who is the ceo", "hi", "?", "share price of tesla"]) {
    const a = ask(q);
    assert.equal(a.matched, false, q);
    assert.equal(a.answer, AMA_KB_FALLBACK, q);
  }
});

test("answers are plain text: tables and links are flattened", () => {
  const t = plain("| Plan | Price |\n| --- | --- |\n| Free | ₹0 |\n\nSee [Pricing](https://ecard.gg/pricing) and **bold**.");
  assert.equal(t, "• Free: ₹0\n\nSee Pricing and bold.");
});

test("answers carry up to 3 safe link buttons that fit the topic", () => {
  const hrefs = (q: string) => ask(q).links.map((l) => l.href);
  assert.ok(hrefs("pricing").includes("/pricing"));
  assert.ok(hrefs("is there a free trial").includes("/pricing/14-day-free-trial"));
  assert.ok(hrefs("is my data safe").includes("/trust-centre"));
  assert.ok(hrefs("api docs").includes("/integrations/api"));
  assert.ok(hrefs("book a demo").includes("/book-a-demo"));
  assert.ok(hrefs("who is the ceo").includes("/contact"), "fallback offers Contact");
  for (const q of ["pricing", "how do I connect telegram", "awards", "soc 2", "forgot password", "who is the ceo", "hi"]) {
    const { links } = ask(q);
    assert.ok(links.length >= 1 && links.length <= 3, `1–3 links: ${q}`);
    for (const l of links) {
      assert.ok(l.label && !/:\/\//.test(l.label), `readable label: ${q} → ${l.label}`);
      assert.equal(safeHref(l.href), l.href, `safe href: ${l.href}`);
    }
    assert.equal(new Set(links.map((l) => l.href)).size, links.length, `no duplicates: ${q}`);
  }
});

test("safeHref keeps site paths and https links, and rejects anything unsafe", () => {
  assert.equal(safeHref("https://ecard.gg/pricing"), "/pricing");
  assert.equal(safeHref("https://www.ecard.gg/pricing?plan=pro#faq"), "/pricing?plan=pro#faq");
  assert.equal(safeHref("/contact"), "/contact");
  assert.equal(safeHref("https://example.com/docs"), "https://example.com/docs");
  for (const bad of ["javascript:alert(1)", "JaVaScRiPt:alert(1)", "data:text/html,x", "//evil.com", "http://ecard.gg/x", "https://user:pw@ecard.gg/", "/a b", "/a\"onmouseover", "\\\\evil", "mailto:x@y.z", ""]) {
    assert.equal(safeHref(bad), null, bad);
  }
});

test("every suggested question chip has a grounded answer", () => {
  assert.ok(AMA_SUGGESTIONS.length >= 3);
  for (const s of AMA_SUGGESTIONS) assert.ok(ask(s.question).matched, s.question);
});
