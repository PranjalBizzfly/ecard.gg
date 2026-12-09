/**
 * Ask Me Anything (/ama): topics, steps, published answers and the validation shared by
 * the form (browser) and /api/ama (server). Client-safe: no server imports.
 */

/** Topics taken from eCard's own product areas (header nav and feature pages). */
export const AMA_TOPICS = [
  { id: "ai-card-scanning", label: "AI Card Scanning" },
  { id: "contacts", label: "Contacts & CRM" },
  { id: "digital-card", label: "Digital Business Card" },
  { id: "follow-ups", label: "Email & WhatsApp Follow-Ups" },
  { id: "telegram", label: "Telegram Bot" },
  { id: "meeting-memory", label: "Meeting Memory" },
  { id: "events", label: "Events & Expos" },
  { id: "integrations", label: "Integrations" },
  { id: "pricing", label: "Pricing & Plans" },
  { id: "team-security", label: "Team & Security" },
  { id: "privacy", label: "Privacy & Your Data" },
  { id: "other", label: "Something Else" },
] as const;
export type AmaTopicId = (typeof AMA_TOPICS)[number]["id"];
export const topicLabel = (id: string) => AMA_TOPICS.find((t) => t.id === id)?.label;

export const AMA_STEPS = [
  { n: "01", title: "Ask", body: "Sign in, type your question and pick a topic. Switch on anonymous mode to hide your name on this page." },
  { n: "02", title: "We Review", body: "Our team reads every question and shortlists the ones most useful to everyone." },
  { n: "03", title: "Experts Answer", body: "Founders, engineers and specialists write clear, honest answers." },
  { n: "04", title: "Published Here", body: "Selected questions and answers appear on this page for everyone to read." },
] as const;

export interface AmaAnswer {
  question: string;
  topic: AmaTopicId;
  askedBy: string; // a name or "Anonymous"
  answer: string;
  answeredBy: string;
  date: string; // ISO date the answer was published
}

/** Published questions and answers. Empty until real answers are approved: never add sample ones. */
export const PUBLISHED_ANSWERS: AmaAnswer[] = [];

/* ---------- Validation (browser and server) ---------- */
export const AMA_LIMITS = { question: [10, 500], name: [2, 60], email: 254 } as const;
export const ANONYMOUS = "Anonymous";

export type AmaField = "question" | "topic" | "name" | "email" | "consent";
export type AmaErrors = Partial<Record<AmaField | "form", string>>;
export interface AmaValues { question: string; topic: string; anonymous: boolean; name: string; email: string; consent: boolean }
export const AMA_FIELD_ORDER: AmaField[] = ["question", "topic", "name", "email", "consent"];

const NAME_RE = /^[\p{L}\s'.-]+$/u;
const EMAIL_RE = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;

export function validateAmaField(field: AmaField, v: AmaValues): string | undefined {
  switch (field) {
    case "question": {
      const q = v.question.trim();
      if (!q) return "Please write your question.";
      if (q.length < AMA_LIMITS.question[0]) return `Please write at least ${AMA_LIMITS.question[0]} characters.`;
      if (q.length > AMA_LIMITS.question[1]) return `Questions can be up to ${AMA_LIMITS.question[1]} characters.`;
      return;
    }
    case "topic":
      if (!topicLabel(v.topic)) return "Please choose a topic.";
      return;
    case "name": {
      // Always required, also in anonymous mode: anonymous only changes the name shown on this page.
      const n = v.name.trim();
      if (!n) return "Please enter your name.";
      if (n.length < AMA_LIMITS.name[0]) return `Name must be at least ${AMA_LIMITS.name[0]} characters.`;
      if (n.length > AMA_LIMITS.name[1]) return `Name can be up to ${AMA_LIMITS.name[1]} characters.`;
      if (!NAME_RE.test(n)) return "Use letters, spaces, hyphens, apostrophes or full stops only.";
      return;
    }
    case "email": {
      const e = v.email.trim();
      if (!e) return "Please enter your email address.";
      if (e.length > AMA_LIMITS.email || !EMAIL_RE.test(e)) return "Please enter a valid email address, like name@company.com.";
      return;
    }
    case "consent":
      if (!v.consent) return "Please tick the box to agree before sending.";
      return;
  }
}

export function validateAma(v: AmaValues): AmaErrors {
  const errors: AmaErrors = {};
  for (const f of AMA_FIELD_ORDER) {
    const e = validateAmaField(f, v);
    if (e) errors[f] = e;
  }
  return errors;
}
