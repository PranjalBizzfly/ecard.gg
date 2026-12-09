/**
 * Integrations Directory data. The only place its content lives.
 *
 * Source of truth is the page registry: name = page title, summary = page description,
 * href = page route, icon = page icon. This file adds grouping only (category, type, plan
 * audience, search words, prominence). An entry whose page does not exist is dropped.
 * Server-only (it imports the registry); the client gets the built list as props.
 */
import { getPage, href, resolveItem } from "./registry";
import { CATEGORY_DEFS, LETTERS, letterOf, search, type DirectoryItem, type IntegrationKind } from "./integrations-shared";

export * from "./integrations-shared";

interface Meta {
  category: string;
  kind: IntegrationKind;
  /** Which plans or customers it applies to, as stated on the page itself. */
  audience: string;
  keywords: string;
  popular?: number;
}

const EVERY_PLAN = "Every plan, including Free";

/** Keyed by the page's registry key. Plan wording comes from each page's own FAQs and plan table. */
const META: Record<string, Meta> = {
  // AI Card Reading: integrations/<model>, "AI scanning is in the base set on every plan"
  "integrations/claude": { category: "ai-card-reading", kind: "AI Model", audience: EVERY_PLAN, keywords: "anthropic claude ai model llm bring your own key byok card reading scanning", popular: 4 },
  "integrations/openai": { category: "ai-card-reading", kind: "AI Model", audience: EVERY_PLAN, keywords: "openai gpt chatgpt ai model llm bring your own key byok key pool card reading", popular: 5 },
  "integrations/gemini": { category: "ai-card-reading", kind: "AI Model", audience: EVERY_PLAN, keywords: "google gemini ai model llm bring your own key byok card reading" },
  "integrations/deepseek": { category: "ai-card-reading", kind: "AI Model", audience: EVERY_PLAN, keywords: "deepseek ai model llm bring your own key byok card reading" },
  "integrations/grok": { category: "ai-card-reading", kind: "AI Model", audience: EVERY_PLAN, keywords: "xai grok ai model llm bring your own key byok card reading" },
  "integrations/azure": { category: "ai-card-reading", kind: "AI Model", audience: EVERY_PLAN, keywords: "microsoft azure openai ai model cloud custom endpoint card reading" },

  // Email Sending: "Email outreach from your own mailbox is in the base set on every plan"
  "integrations/gmail": { category: "email-sending", kind: "SMTP Mailbox", audience: EVERY_PLAN, keywords: "google gmail email mailbox smtp intro emails outreach", popular: 2 },
  "integrations/outlook": { category: "email-sending", kind: "SMTP Mailbox", audience: EVERY_PLAN, keywords: "microsoft outlook office 365 microsoft 365 email mailbox smtp intro emails", popular: 8 },
  "integrations/zoho-mail": { category: "email-sending", kind: "SMTP Mailbox", audience: EVERY_PLAN, keywords: "zoho mail email mailbox smtp own domain intro emails" },
  "integrations/sendgrid": { category: "email-sending", kind: "SMTP Mailbox", audience: EVERY_PLAN, keywords: "twilio sendgrid email relay smtp high volume events intro emails" },
  "integrations/brevo": { category: "email-sending", kind: "SMTP Mailbox", audience: EVERY_PLAN, keywords: "brevo sendinblue email relay smtp intro emails" },
  "integrations/mailgun": { category: "email-sending", kind: "SMTP Mailbox", audience: EVERY_PLAN, keywords: "mailgun email relay smtp delivery logs intro emails" },
  "integrations/amazon-ses": { category: "email-sending", kind: "SMTP Mailbox", audience: EVERY_PLAN, keywords: "amazon aws ses simple email service relay smtp intro emails" },
  "integrations/resend": { category: "email-sending", kind: "SMTP Mailbox", audience: EVERY_PLAN, keywords: "resend email relay smtp intro emails" },
  "integrations/smtp": { category: "email-sending", kind: "SMTP Mailbox", audience: EVERY_PLAN, keywords: "smtp host server any mailbox email custom domain intro emails", popular: 7 },

  // Chat & Messaging: plan table lists Telegram and WhatsApp on every plan
  "integrations/telegram": { category: "chat-messaging", kind: "Built In", audience: EVERY_PLAN, keywords: "telegram bot chat scan card photo mobile on the go", popular: 1 },
  "integrations/whatsapp": { category: "chat-messaging", kind: "Built In", audience: EVERY_PLAN, keywords: "whatsapp message follow-up chat english hindi marathi mobile", popular: 3 },

  // Contacts, Calendar & Maps
  "integrations/google-contacts": { category: "contacts-calendar-maps", kind: "Connection", audience: "Starter plan and above", keywords: "google contacts sync address book phone gmail", popular: 6 },
  "features/meeting-memory/calendar-and-meet-booking": { category: "contacts-calendar-maps", kind: "Connection", audience: "Starter plan and above", keywords: "google calendar meet booking meetings schedule" },
  "integrations/google-maps": { category: "contacts-calendar-maps", kind: "Built In", audience: EVERY_PLAN, keywords: "google maps address check verification location card scanning" },

  // Data & Developers
  "integrations/csv-import": { category: "data-developers", kind: "Built In", audience: EVERY_PLAN, keywords: "csv import spreadsheet excel bulk upload contacts migrate data" },
  "features/contact-management/csv-export": { category: "data-developers", kind: "Built In", audience: EVERY_PLAN, keywords: "csv export spreadsheet excel bulk download backup contacts data" },
  "integrations/webhooks": { category: "data-developers", kind: "Connection", audience: "Professional plan and above", keywords: "webhooks signed events new contact crm automation developer api" },
  "integrations/api": { category: "data-developers", kind: "Connection", audience: "Ask the eCard team: not listed by plan", keywords: "api developer access endpoints crm automation" },

  // Paying For eCard
  "integrations/razorpay-upi": { category: "paying-for-ecard", kind: "Payment Method", audience: "Customers paying in India", keywords: "razorpay upi net banking wallets emi cards india payment billing gst rupee inr" },
  "integrations/stripe": { category: "paying-for-ecard", kind: "Payment Method", audience: "Customers outside India", keywords: "stripe card payment billing international local currency" },
};

export const DIRECTORY: DirectoryItem[] = Object.entries(META).flatMap(([key, m]) => {
  const [slug] = resolveItem([key, ""]);
  const page = getPage(slug);
  if (!page) return []; // never list an integration without a real page
  return [{
    slug: page.slug,
    href: href(page.slug),
    name: page.title,
    summary: page.description,
    audience: m.audience,
    category: m.category,
    kind: m.kind,
    keywords: m.keywords,
    popular: m.popular ?? null,
    icon: page.icon ?? "link",
  }];
});

/** Only categories that have entries. */
export const CATEGORIES = CATEGORY_DEFS.filter((c) => DIRECTORY.some((d) => d.category === c.id));

export const POPULAR = DIRECTORY.filter((d) => d.popular != null).sort((a, b) => (a.popular ?? 0) - (b.popular ?? 0));
export const categoryName = (id: string) => CATEGORY_DEFS.find((c) => c.id === id)?.name ?? id;
export const categoryCount = (id: string) => DIRECTORY.filter((d) => d.category === id).length;
export const hasLetter = (l: string) => DIRECTORY.some((d) => letterOf(d.name) === l);
export { LETTERS, letterOf };

/** Suggested searches; a term is offered only if it returns at least one result. */
const SEARCH_TERMS: { label: string; q: string }[] = [
  { label: "Email integrations", q: "email" },
  { label: "AI model integrations", q: "ai model" },
  { label: "Bring your own AI key", q: "byok" },
  { label: "SMTP relays", q: "smtp relay" },
  { label: "Google tools", q: "google" },
  { label: "Telegram bot", q: "telegram" },
  { label: "WhatsApp follow-ups", q: "whatsapp" },
  { label: "CSV import and export", q: "csv" },
  { label: "Webhooks and API", q: "webhooks api" },
  { label: "Paying by UPI", q: "upi" },
  { label: "Every plan, including Free", q: "free" },
];
export const TOP_SEARCHES = SEARCH_TERMS.filter((t) => search(DIRECTORY, t.q).length > 0);

/** Words shown in the empty state; each is checked to return results. */
export const EMPTY_TIPS = ["Gmail", "Claude", "Telegram", "CSV", "Webhooks"].filter((w) => search(DIRECTORY, w).length > 0);

/** Page metadata built from the real count and real examples. */
export const DIRECTORY_SEO = {
  title: `eCard Integrations: ${DIRECTORY.length} AI, Email & Messaging Tools`,
  description: `Browse ${DIRECTORY.length} eCard integrations: Claude and OpenAI for card reading, Gmail or any SMTP host for intros, plus Telegram, WhatsApp, Google Contacts and webhooks.`,
};
