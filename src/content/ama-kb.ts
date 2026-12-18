/**
 * Ask Me Anything knowledge base: shared settings. Client-safe (no server imports).
 *
 * The knowledge base itself is public/docs/ama-knowledge-base.md. It is generated from the site's own content
 * (npm run ama-kb), served for download, and read on the server by /api/ama/answer to answer questions.
 * The fallback reply and the synonyms below are written into the document (sections 10 and 11), and the
 * answer route reads them back from the document, so the document stays the single source of truth.
 */

export const AMA_KB = {
  /** File name used for downloads. */
  file: "ama-knowledge-base.md",
  /** Static copy in /public (direct link). */
  staticPath: "/docs/ama-knowledge-base.md",
  /** Download route: same file with Content-Type text/markdown and an attachment header. */
  downloadPath: "/api/ama/knowledge-base",
  /** Answer route: POST { question } → grounded answer or the fallback reply. */
  answerPath: "/api/ama/answer",
  /** Bump when the structure of the document changes. */
  version: "1.0.0",
} as const;

/**
 * Suggested questions shown as chips under the welcome message. Tapping one asks it straight away.
 * label = chip text, question = what is sent. Edit freely: each should be answered by the knowledge base
 * (tests/ama-kb.test.ts checks that every suggestion finds an answer).
 */
export const AMA_SUGGESTIONS: { label: string; question: string }[] = [
  { label: "Pricing", question: "pricing" },
  { label: "Is there a free trial?", question: "Is there a free trial?" },
  { label: "Which AI reads my cards?", question: "Which AI reads my cards?" },
  { label: "Connect Telegram", question: "How do I connect Telegram?" },
  { label: "Is my data safe?", question: "Is my data safe?" },
  { label: "Book a demo", question: "How do I book a demo?" },
];

/** What the assistant says when the document does not cover a question. */
export const AMA_KB_FALLBACK =
  "Please contact us and our team will help you with this. Use the Contact page or email contact@ecard.gg.";

/** Common words and phrasings, and the section of the document that answers them. */
export const AMA_KB_SYNONYMS: { terms: string[]; section: string }[] = [
  { terms: ["cost", "price", "pricing", "prices", "charges", "fee", "fees", "plans", "plan", "subscription", "how much", "rate", "tariff", "rupees", "inr", "₹"], section: "Plans, Pricing & Limits" },
  { terms: ["free", "free plan", "free tier", "no cost", "zero"], section: "Plans, Pricing & Limits" },
  { terms: ["trial", "free trial", "try", "test drive", "demo account", "14-day", "14 day"], section: "Plans, Pricing & Limits" },
  { terms: ["pay", "payment", "payments", "upi", "card payment", "credit card", "debit card", "net banking", "wallet", "emi", "invoice", "gst", "tax", "billing", "bill", "checkout"], section: "Plans, Pricing & Limits" },
  { terms: ["cancel", "cancellation", "unsubscribe", "stop subscription", "refund", "refunds", "money back"], section: "Plans, Pricing & Limits" },
  { terms: ["yearly", "annual", "annually", "monthly", "per month", "per year", "billing cycle"], section: "Plans, Pricing & Limits" },
  { terms: ["limit", "limits", "quota", "scans", "scan limit", "users", "seats", "storage", "gb", "unlimited"], section: "Plans, Pricing & Limits" },
  { terms: ["fair price", "fair pricing", "country price", "country discount", "discount", "gdp", "tier", "ppp", "regional pricing"], section: "Plans, Pricing & Limits" },
  { terms: ["offer", "offers", "deal", "deals", "coupon", "promo", "promotion", "christmas", "new year", "sale"], section: "Plans, Pricing & Limits" },
  { terms: ["login", "log in", "sign in", "signin", "sign-in", "account", "password", "forgot password", "reset password", "locked out"], section: "Core Features & Workflows" },
  { terms: ["sign up", "signup", "sign-up", "register", "registration", "create account", "get started", "onboarding"], section: "Core Features & Workflows" },
  { terms: ["scan", "scanning", "ocr", "read card", "visiting card", "business card", "card reader", "extract", "extraction"], section: "Core Features & Workflows" },
  { terms: ["ai", "ai model", "llm", "model", "claude", "openai", "gpt", "chatgpt", "gemini", "deepseek", "grok", "azure", "byok", "own key", "api key", "key pool", "failover"], section: "Integrations & Technical Requirements" },
  { terms: ["contacts", "crm", "contact management", "tags", "events", "duplicate", "merge", "blacklist", "archive", "search contacts"], section: "Core Features & Workflows" },
  { terms: ["import", "export", "csv", "excel", "spreadsheet", "bulk", "backup", "download contacts"], section: "Core Features & Workflows" },
  { terms: ["digital card", "digital business card", "qr", "qr code", "vcard", "save to contacts", "short link", "share card"], section: "Core Features & Workflows" },
  { terms: ["email", "mail", "smtp", "gmail", "outlook", "zoho", "sendgrid", "brevo", "mailgun", "ses", "resend", "intro email", "follow up", "follow-up", "followup", "outreach"], section: "Integrations & Technical Requirements" },
  { terms: ["whatsapp", "whats app", "wa", "hindi", "marathi", "language", "languages"], section: "Core Features & Workflows" },
  { terms: ["telegram", "bot", "telegram bot", "one-time code", "link telegram"], section: "Core Features & Workflows" },
  { terms: ["meeting", "meeting memory", "voice note", "notes", "remember", "calendar", "google meet", "booking"], section: "Core Features & Workflows" },
  { terms: ["analytics", "tracking", "tracked link", "opens", "views", "clicks", "pdf", "brochure"], section: "Core Features & Workflows" },
  { terms: ["api", "webhook", "webhooks", "integration", "integrations", "zapier", "connect", "sync", "google contacts", "developer", "endpoint"], section: "Integrations & Technical Requirements" },
  { terms: ["app", "mobile app", "android", "ios", "iphone", "install", "download app", "browser", "phone", "requirements", "device"], section: "Integrations & Technical Requirements" },
  { terms: ["team", "roles", "role", "permissions", "admin", "owner", "manager", "member", "guest", "scan-only", "invite"], section: "Core Features & Workflows" },
  { terms: ["white label", "white-label", "whitelabel", "custom domain", "branding", "logo", "own brand"], section: "Plans, Pricing & Limits" },
  { terms: ["security", "secure", "safe", "encryption", "encrypted", "aes", "2fa", "two-factor", "mfa", "audit log", "login alerts", "trusted devices", "recovery codes"], section: "Security, Privacy & Data Handling" },
  { terms: ["privacy", "data", "gdpr", "dpdp", "personal data", "consent", "delete", "deletion", "hosting", "hosted", "data location", "subprocessors", "dpa"], section: "Security, Privacy & Data Handling" },
  { terms: ["soc 2", "soc2", "iso", "iso 27001", "certification", "certified", "compliance", "audit report", "pen test", "penetration test", "vulnerability", "bug bounty"], section: "Security, Privacy & Data Handling" },
  { terms: ["terms", "terms of service", "privacy policy", "cookie", "cookies", "legal", "policy", "policies", "acceptable use"], section: "Security, Privacy & Data Handling" },
  { terms: ["contact", "support", "help", "customer care", "helpdesk", "email address", "phone number", "call", "reach", "talk to someone", "human", "sales"], section: "Support, Contact & Demo Booking" },
  { terms: ["demo", "book a demo", "schedule", "meeting slot", "walkthrough", "presentation", "call with sales"], section: "Support, Contact & Demo Booking" },
  { terms: ["ama", "ask me anything", "ask a question", "anonymous", "published answers"], section: "Support, Contact & Demo Booking" },
  { terms: ["award", "awards", "recognition", "rating", "ratings", "reviews", "g2", "capterra", "clutch", "badge"], section: "Awards & Recognition" },
  { terms: ["enterprise", "large team", "custom pricing", "contract", "sla", "procurement", "volume"], section: "Plans, Pricing & Limits" },
  { terms: ["what is ecard", "about", "overview", "who is it for", "use case", "use cases", "benefits", "why ecard"], section: "Product / Platform Overview" },
];
