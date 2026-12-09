/**
 * Integrations Directory: types, categories, type labels and pure helpers.
 * Client-safe: imports nothing from the page registry, so the browser bundle stays small.
 * The list itself is built on the server in ./integrations-directory.ts.
 */
import type { IconName } from "./types";

/** Type labels used by eCard's own pages (plan table, integration pages). No "Live" status. */
export const KINDS = ["Built In", "AI Model", "SMTP Mailbox", "Connection", "Payment Method"] as const;
export type IntegrationKind = (typeof KINDS)[number];

export interface CategoryDef {
  id: string;
  name: string;
  blurb: string;
  icon: IconName;
}

/** Categories named for what each group does inside eCard. Each one has entries. */
export const CATEGORY_DEFS: CategoryDef[] = [
  { id: "ai-card-reading", name: "AI Card Reading", blurb: "The models that read names, titles and numbers off your visiting cards.", icon: "brain" },
  { id: "email-sending", name: "Email Sending", blurb: "Mailboxes and SMTP relays that send your intro emails from your own address.", icon: "mail" },
  { id: "chat-messaging", name: "Chat & Messaging", blurb: "Scan cards from a Telegram chat and send follow-ups through WhatsApp.", icon: "message" },
  { id: "contacts-calendar-maps", name: "Contacts, Calendar & Maps", blurb: "Google tools that keep contacts, meetings and card addresses in step.", icon: "users" },
  { id: "data-developers", name: "Data & Developers", blurb: "Move contacts in and out of eCard, or push new ones to your own systems.", icon: "code" },
  { id: "paying-for-ecard", name: "Paying For eCard", blurb: "The ways to pay for an eCard subscription in India and abroad.", icon: "rupee" },
];

export interface DirectoryItem {
  slug: string;
  href: string;
  name: string;
  summary: string;
  audience: string;
  category: string;
  kind: IntegrationKind;
  keywords: string;
  popular: number | null;
  icon: IconName;
}

export const SORTS = [
  { id: "popular", label: "Most Popular", phrase: "most popular" },
  { id: "az", label: "A to Z", phrase: "name, A to Z" },
  { id: "category", label: "Category", phrase: "category" },
] as const;
export type SortId = (typeof SORTS)[number]["id"];

/* ---------- Letters ---------- */
export const LETTERS = ["0-9", ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"] as const;
export const LETTER_RE = /^([A-Z]|0-9)$/;
export function letterOf(name: string): string {
  const c = name.trim().charAt(0).toUpperCase();
  return /[0-9]/.test(c) ? "0-9" : c;
}

/* ---------- Search ---------- */
export const tokens = (q: string) => q.toLowerCase().split(/\s+/).map((t) => t.trim()).filter(Boolean);

const catName = (id: string) => CATEGORY_DEFS.find((c) => c.id === id)?.name ?? id;

/**
 * Relevance score for one item. Every word must match somewhere (AND); returns 0 if any word misses.
 * Per word: name match 5, category or keyword match 3, summary / audience / type match 1.
 */
export function score(item: DirectoryItem, words: string[]): number {
  if (!words.length) return 0;
  const name = item.name.toLowerCase();
  const strong = `${catName(item.category)} ${item.keywords}`.toLowerCase();
  const weak = `${item.summary} ${item.audience} ${item.kind}`.toLowerCase();
  let total = 0;
  for (const w of words) {
    if (name.includes(w)) total += 5;
    else if (strong.includes(w)) total += 3;
    else if (weak.includes(w)) total += 1;
    else return 0;
  }
  return total;
}

/** Items that match every word of the query, best first. */
export function search(items: DirectoryItem[], q: string): DirectoryItem[] {
  const words = tokens(q);
  if (!words.length) return items;
  return items
    .map((item) => ({ item, s: score(item, words) }))
    .filter((r) => r.s > 0)
    .sort((a, b) => b.s - a.s || a.item.name.localeCompare(b.item.name))
    .map((r) => r.item);
}

export const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
