/**
 * Ask Me Anything knowledge base: parse the Markdown document and find the passage that answers a question.
 * Pure functions (no file or network access), so they run in tests and on the server alike.
 *
 * Answers are extractive: the reply is always text taken from the document, never generated. When no passage
 * matches well enough, the caller gets matched: false and the document's own fallback reply.
 */
import { AMA_KB_FALLBACK } from "@/content/ama-kb";

export interface KbChunk {
  id: number;
  /** Top-level section, e.g. "Plans, Pricing & Limits". */
  section: string;
  /** Heading of the passage (the question, for FAQ entries). */
  heading: string;
  /** Tokens of the heading and its alternative phrasings. */
  head: Set<string>;
  /** Sub-section the passage sits in, e.g. "9.1 Quick Answers". */
  group: string;
  isFaq: boolean;
  aliases: string[];
  body: string;
  source?: { label: string; url: string };
  /** Weighted term counts and total weight, for scoring. */
  tf: Map<string, number>;
  len: number;
}

/** A link button under an answer. href is a site path ("/pricing") or an https URL; never anything else. */
export interface KbLink { label: string; href: string }

export interface KnowledgeBase {
  chunks: KbChunk[];
  synonyms: { terms: string[]; section: string }[];
  /** Link buttons per section (section 11, "Links For Each Section"), plus "Fallback". */
  links: Map<string, KbLink[]>;
  /** Known page labels by href, so site URLs inside an answer can become buttons. */
  labels: Map<string, string>;
  fallback: string;
  df: Map<string, number>;
  avgLen: number;
}

export interface KbAnswer {
  matched: boolean;
  answer: string;
  /** Up to MAX_LINKS link buttons: the page the answer came from first, then pages for the topic. */
  links: KbLink[];
  /** The FAQ question or heading that was matched. */
  heading?: string;
  section?: string;
  source?: { label: string; url: string };
  related: { heading: string; section: string }[];
}

/* ---------- text ---------- */
const STOP = new Set(("a an the and or but if of to in on at for from by with about into over as is are was were be been being am do does did done doing have has had " +
  "i me my we our you your he she it its they them their this that these those there here what which who whom whose when where why how " +
  "can could would should will shall may might must not no yes so than too very just also any some all each every more most other such only own same " +
  "please tell know want need like get got give let make use using used hi hello hey thanks thank ok okay").split(" "));

const stem = (w0: string) => {
  let w = w0;
  // -ing / -ed: scanning → scan, priced → pric, connected → connect
  if (w.length > 5 && w.endsWith("ing")) w = w.slice(0, -3);
  else if (w.length > 5 && w.endsWith("ed") && !w.endsWith("eed")) w = w.slice(0, -2);
  if (w !== w0) {
    if (/([b-df-hj-np-tv-z])\1$/.test(w) && !/(ll|ss)$/.test(w)) w = w.slice(0, -1);
    return w;
  }
  if (w.length > 4 && w.endsWith("ies")) return w.slice(0, -3) + "y";
  if (w.length > 4 && /(ches|shes|sses|xes)$/.test(w)) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith("s") && !w.endsWith("ss") && !w.endsWith("us")) w = w.slice(0, -1);
  // price / pricing → pric, share / sharing → shar
  return w.length > 4 && w.endsWith("e") && !w.endsWith("ee") ? w.slice(0, -1) : w;
};
/** Lowercase words with light stemming. Keeps numbers and ₹. Stop words are dropped unless keepStop. */
export function tokens(text: string, keepStop = false): string[] {
  return text
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/'s\b/g, "")
    .replace(/(\d),(\d)/g, "$1$2")
    .replace(/₹/g, " ₹ ")
    .split(/[^\p{L}\p{N}₹]+/u)
    .filter((w) => w && (keepStop || !STOP.has(w)))
    .map(stem);
}
const phrase = (t: string) => ` ${tokens(t, true).join(" ")} `;

/** Markdown → plain text for a chat bubble: links to their text, tables to "label: value" lines. */
export function plain(md: string): string {
  const out: string[] = [];
  let header: string[] | null = null;
  for (const raw of md.split("\n")) {
    const line = raw.trimEnd();
    if (/^\|/.test(line)) {
      const cells = line.replace(/^\||\|$/g, "").split(/(?<!\\)\|/).map((c) => c.replace(/\\\|/g, "|").trim());
      if (cells.every((c) => /^:?-{3,}:?$/.test(c))) continue;
      if (!header) { header = cells; continue; }
      const [first, ...rest] = cells;
      out.push(cells.length === 2 ? `• ${first}: ${rest[0]}` : `• ${first}: ${rest.map((c, i) => `${header![i + 1]} ${c}`).join(" · ")}`);
      continue;
    }
    header = null;
    out.push(line.replace(/^- /, "• ").replace(/^> /, ""));
  }
  return out.join("\n")
    .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/* ---------- links ---------- */
const SITE_HOSTS = new Set(["ecard.gg", "www.ecard.gg"]);
const MAX_LINKS = 3;

/**
 * Makes a link safe to render: eCard URLs become site paths (so they work on any host the site runs on), other
 * https URLs are kept as they are, and everything else (javascript:, data:, http:, "//host", odd characters) is
 * rejected with null.
 */
export function safeHref(raw: string): string | null {
  const s = raw.trim();
  if (!s || s.length > 500 || /[\s<>"'`\\\u0000-\u001f]/.test(s)) return null;
  if (s.startsWith("/")) return s.startsWith("//") ? null : s;
  let u: URL;
  try { u = new URL(s); } catch { return null; }
  if (u.protocol !== "https:" || u.username || u.password) return null;
  if (SITE_HOSTS.has(u.hostname)) return `${u.pathname}${u.search}${u.hash}` || "/";
  return u.toString();
}

const mdLinks = (text: string): KbLink[] =>
  [...text.matchAll(/\[([^\]]+)\]\(([^)\s]+)\)/g)].flatMap((m) => { const href = safeHref(m[2]); return href ? [{ label: m[1].trim(), href }] : []; });

const clip = (s: string, max = 700) => {
  if (s.length <= max) return s;
  const cut = s.slice(0, max);
  const at = Math.max(cut.lastIndexOf("\n"), cut.lastIndexOf(". "));
  return `${cut.slice(0, at > max * 0.5 ? at + 1 : max).trimEnd()} …`;
};

/* ---------- parse ---------- */
const W_HEAD = 3;

export function parseKnowledgeBase(md: string): KnowledgeBase {
  const lines = md.replace(/\r\n/g, "\n").split("\n");
  const chunks: KbChunk[] = [];
  let section = "", group = "";
  let cur: { heading: string; isFaq: boolean; body: string[] } | null = null;
  const skip = (s: string) => /Fallback|Synonyms|Appendix|Document Metadata/i.test(s);

  const flush = () => {
    if (!cur || skip(section)) { cur = null; return; }
    const bodyLines: string[] = [];
    let aliases: string[] = [];
    let source: KbChunk["source"];
    for (const l of cur.body) {
      const also = l.match(/^Also asked as:\s*(.+)$/);
      const src = l.match(/^Source:\s*(.+)$/);
      if (also) aliases = also[1].split(" · ").map((a) => a.trim()).filter(Boolean);
      else if (src) {
        const m = src[1].match(/\[([^\]]+)\]\((https?:[^)\s]+)\)/);
        source = m ? { label: m[1], url: m[2] } : { label: src[1].trim(), url: src[1].trim() };
      } else bodyLines.push(l);
    }
    const body = bodyLines.join("\n").trim();
    if (!body) { cur = null; return; }
    const tf = new Map<string, number>();
    const add = (text: string, w: number) => { for (const t of tokens(text)) tf.set(t, (tf.get(t) ?? 0) + w); };
    add(cur.heading, W_HEAD);
    for (const a of aliases) add(a, W_HEAD);
    add(group, 1);
    add(body, 1);
    let len = 0;
    for (const v of tf.values()) len += v;
    const head = new Set([cur.heading, ...aliases].flatMap((x) => tokens(x)));
    chunks.push({ id: chunks.length, section, heading: cur.heading, head, group, isFaq: cur.isFaq, aliases, body, source, tf, len });
    cur = null;
  };

  for (const line of lines) {
    const h = line.match(/^(#{1,4})\s+(.*)$/);
    if (h) {
      flush();
      const level = h[1].length, text = h[2].trim();
      if (level <= 2) { section = text.replace(/^\d+\.\s*/, ""); group = ""; cur = { heading: section, isFaq: false, body: [] }; }
      else if (level === 3) { group = text; cur = { heading: text, isFaq: false, body: [] }; }
      else cur = { heading: text.replace(/^Q:\s*/, ""), isFaq: /^Q:/.test(text), body: [] };
      continue;
    }
    // A bold page title line inside the FAQ list starts a new group.
    const pageTitle = line.match(/^\*\*([^*]+)\*\* \((https?:[^)]+)\)$/);
    if (pageTitle) { flush(); group = pageTitle[1]; continue; }
    cur?.body.push(line);
  }
  flush();

  // Synonyms and link tables (section 11) and the fallback reply (section 10) come from the document itself.
  const synonyms: KnowledgeBase["synonyms"] = [];
  const links = new Map<string, KbLink[]>();
  const labels = new Map<string, string>();
  let fallback = "";
  let where = "", sub = "";
  for (const line of lines) {
    const h2 = line.match(/^##\s+(.*)$/);
    if (h2) { where = h2[1]; sub = ""; continue; }
    const h3 = line.match(/^###\s+(.*)$/);
    if (h3) { sub = h3[1]; continue; }
    if (/Synonyms/i.test(where) && /^\|/.test(line) && !/^\|\s*-/.test(line)) {
      const [first, second] = line.replace(/^\||\|$/g, "").split(/(?<!\\)\|/).map((c) => c.trim());
      if (!first || !second || /^(Terms|Section)\b/i.test(first)) continue;
      if (/^Links/i.test(sub)) {
        const ls = mdLinks(second);
        links.set(first, ls);
        for (const l of ls) labels.set(l.href, l.label);
      } else synonyms.push({ terms: first.split(",").map((t) => t.trim()).filter(Boolean), section: second });
    }
    if (/Fallback/i.test(where) && !fallback && /^>\s+/.test(line)) fallback = line.replace(/^>\s+/, "").trim();
  }

  const df = new Map<string, number>();
  for (const c of chunks) for (const t of c.tf.keys()) df.set(t, (df.get(t) ?? 0) + 1);
  const avgLen = chunks.reduce((s, c) => s + c.len, 0) / Math.max(chunks.length, 1);
  return { chunks, synonyms, links, labels, fallback: fallback || AMA_KB_FALLBACK, df, avgLen };
}

/** Link buttons for an answer: its source page, site pages named in the answer, then the topic's links. */
function linksFor(kb: KnowledgeBase, chunk: KbChunk | null, topic: string | undefined): KbLink[] {
  const out: KbLink[] = [];
  const push = (l: KbLink | null | undefined) => {
    if (!l || out.length >= MAX_LINKS) return;
    const href = safeHref(l.href);
    if (!href || out.some((o) => o.href === href)) return;
    // A bare URL is not a readable button label: use the known page name instead, or skip it.
    const label = /:\/\/|^\//.test(l.label) ? kb.labels.get(href) : l.label.trim();
    if (label) out.push({ label, href });
  };
  if (chunk?.source) push({ label: chunk.source.label, href: chunk.source.url });
  if (chunk) for (const m of chunk.body.matchAll(/https:\/\/(?:www\.)?ecard\.gg[^\s),.;]*/g)) {
    const href = safeHref(m[0]);
    const label = href ? kb.labels.get(href) : undefined;
    if (href && label) push({ label, href });
  }
  for (const l of kb.links.get(topic ?? "") ?? kb.links.get("Support, Contact & Demo Booking") ?? []) push(l);
  return out;
}

/* ---------- search ---------- */
const K1 = 1.2, B = 0.75;
const BRAND = "ecard";
const MIN_SCORE = 4;

export function answerQuestion(kb: KnowledgeBase, question: string): KbAnswer {
  const fallback: KbAnswer = { matched: false, answer: kb.fallback, links: (kb.links.get("Fallback") ?? []).slice(0, MAX_LINKS), related: [] };
  // Expand the question with synonyms from the document's own map.
  const q = phrase(question);
  const groups = kb.synonyms.filter((g) => g.terms.some((t) => q.includes(phrase(t))));
  // "eCard" is in almost every passage, so it only counts when nothing else is asked ("what is eCard?").
  const all = [...new Set(tokens(question))];
  let original = all.filter((t) => t !== BRAND);
  if (!original.length) original = all.length ? all : [...new Set(groups.flatMap((g) => g.terms.flatMap((t) => tokens(t))))].slice(0, 12);
  if (!original.length) return fallback;
  const mates = new Map<string, Set<string>>(); // original token → its synonym group's tokens
  const expanded = new Map<string, number>();
  for (const g of groups) {
    const gt = new Set(g.terms.flatMap((t) => tokens(t)));
    for (const t of original) if (gt.has(t) || g.terms.some((x) => phrase(x).includes(` ${t} `))) mates.set(t, new Set([...(mates.get(t) ?? []), ...gt]));
    for (const t of gt) if (!original.includes(t)) expanded.set(t, 0.15);
  }
  const weights = new Map<string, number>([...expanded, ...original.map((t) => [t, 1] as [string, number])]);
  const sections = new Set(groups.map((g) => g.section));
  const N = kb.chunks.length;

  const scored = kb.chunks.map((c) => {
    let s = 0;
    for (const [t, w] of weights) {
      const f = c.tf.get(t);
      if (!f) continue;
      const df = kb.df.get(t) ?? 0;
      const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5));
      s += w * idf * ((f * (K1 + 1)) / (f + K1 * (1 - B + (B * c.len) / kb.avgLen)));
    }
    if (!s) return { c, s: 0, cover: 0 };
    const covered = original.filter((t) => c.tf.has(t) || [...(mates.get(t) ?? [])].some((m) => c.tf.has(m))).length;
    const cover = covered / original.length;
    // A question whose wording (or an alternative phrasing) matches closely wins over a passage that only mentions the words.
    s *= 1 + 0.8 * (original.filter((t) => c.head.has(t)).length / original.length);
    if (c.isFaq) s *= c.group.startsWith("9.1") ? 1.35 : c.group.startsWith("9.2") ? 1.15 : 1.05;
    if (sections.has(c.section)) s *= 1.15;
    return { c, s: s * (0.4 + 0.6 * cover), cover };
  }).filter((x) => x.s > 0).sort((a, b) => b.s - a.s);

  const best = scored[0];
  const needCover = original.length === 1 ? 1 : original.length === 2 ? 0.5 : 0.4;
  if (!best || best.s < MIN_SCORE || best.cover < needCover) return fallback;

  const related: KbAnswer["related"] = [];
  for (const x of scored.slice(1)) {
    if (related.length === 2 || x.s < best.s * 0.55) break;
    if (x.c.heading !== best.c.heading && !related.some((r) => r.heading === x.c.heading)) related.push({ heading: x.c.heading, section: x.c.section });
  }
  // The topic picks the link buttons: the answer's own section, unless that is the FAQ list, in which case the
  // section the question's words point to (synonyms table).
  const topic = kb.links.has(best.c.section) ? best.c.section : groups[0]?.section;
  return {
    matched: true,
    answer: clip(plain(best.c.body)),
    links: linksFor(kb, best.c, topic),
    heading: best.c.heading,
    section: best.c.section,
    source: best.c.source,
    related,
  };
}
