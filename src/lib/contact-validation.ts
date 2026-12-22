import { countryByIso, phonePrefixError } from "@/content/countries";

export type ContactField = "name" | "email" | "country" | "phone" | "company" | "topic" | "otherTopic" | "companyCount" | "message";
export type ContactValues = Record<ContactField, string>;
export type ContactErrors = Partial<Record<ContactField, string>>;

export const FIELD_ORDER: ContactField[] = ["name", "email", "country", "phone", "company", "topic", "otherTopic", "companyCount", "message"];
export const LIMITS = { name: [2, 60], company: [0, 100], message: [10, 1000], email: [0, 254], otherTopic: [3, 60] } as const;

/** Choices for the Topic dropdown. "Other" asks for a topic in the visitor's own words. */
export const TOPICS = ["Sales And Pricing", "Product Questions", "Book A Demo", "Technical Support", "Billing And Payments", "Partnerships", "Other"] as const;
export const OTHER_TOPIC = "Other";
/** Choices for the Company Size dropdown (number of people at the visitor's company). */
export const COMPANY_COUNTS = ["Just Me", "2 To 10 People", "11 To 50 People", "51 To 200 People", "201 To 1,000 People", "More Than 1,000 People"] as const;

const NAME_RE = /^[\p{L}\s'.]+$/u;
const EMAIL_RE = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;
const TLDS = "com|net|org|io|co|in|gg|ru|xyz|top|biz|info|me|ly|cc|app|dev|site|online|shop|club|vip|link|click";
const LINK_RE = new RegExp(`(https?:|ftp:|www\\.|\\b[a-z0-9-]+\\.(?:${TLDS})\\b)`, "i");
const EMAIL_IN_TEXT = /[^\s@]+@[^\s@]+\.[^\s@]+/g;
/** Characters allowed in free text: letters, numbers, spaces and common punctuation. */
const TEXT_RE = /^[\p{L}\p{N}\p{M}\s.,;:!?'"’“”()\-_/&%+@#*₹$€£\n\r]+$/u;

/** Shared checks for free text. Returns a message, or undefined when the text looks real. */
function textProblem(v: string, what: string, minWords: number): string | undefined {
  if (/[<>]/.test(v) || /&[a-z#0-9]+;/i.test(v)) return `${what} cannot contain HTML or special tags.`;
  if (LINK_RE.test(v.replace(EMAIL_IN_TEXT, ""))) return `${what} cannot contain links.`;
  if (!TEXT_RE.test(v)) return `${what} has characters we cannot accept. Use letters, numbers and normal punctuation.`;
  const letters = (v.match(/[\p{L}\p{M}]/gu) ?? []).length;
  const compact = v.replace(/\s/g, "").length;
  const words = v.toLowerCase().split(/\s+/).filter((w) => /\p{L}/u.test(w));
  const unique = new Set(words.map((w) => w.replace(/[^\p{L}\p{N}]/gu, "")));
  if (letters < 3 || letters / compact < 0.6 || /(.)\1{4,}/u.test(v) || words.length < minWords || (words.length > 2 && unique.size < 2)
    || words.some((w) => w.length > 25)) return `Please write ${what.toLowerCase()} in real words.`;
}

/** Checks one field. Values are trimmed first. Returns an error message or undefined. */
export function validateField(field: ContactField, raw: string, all?: Partial<ContactValues>): string | undefined {
  const v = (raw ?? "").trim();
  switch (field) {
    case "name":
      if (!v) return "Please enter your name.";
      if (!NAME_RE.test(v)) return "Use letters, spaces, apostrophes or full stops only.";
      if (v.length < LIMITS.name[0]) return "Name must be at least 2 characters.";
      if (v.length > LIMITS.name[1]) return "Name must be 60 characters or fewer.";
      return;
    case "email":
      if (!v) return "Please enter your email address.";
      if (v.length > LIMITS.email[1] || !EMAIL_RE.test(v)) return "Please enter a valid email address, like name@company.com.";
      return;
    case "country":
      if (!countryByIso(v)) return "Please choose a country code.";
      return;
    case "phone": {
      if (!v) return "Please enter your phone number.";
      if (!/^\d+$/.test(v)) return "Use digits only.";
      const c = countryByIso((all?.country ?? "").trim());
      // A wrong first digit can't be fixed by typing more, so it is reported before the length.
      const prefix = c && phonePrefixError(c.iso, v);
      if (prefix) return prefix;
      const [min, max] = c ? [c.min, c.max] : [6, 15];
      if (v.length < min || v.length > max) {
        const need = min === max ? `${min}` : `${min} to ${max}`;
        return `${c ? `${c.name} numbers have` : "Numbers have"} ${need} digits. You entered ${v.length}.`;
      }
      return;
    }
    case "company":
      if (v.length > LIMITS.company[1]) return "Company must be 100 characters or fewer.";
      if (v && (/[<>]/.test(v) || LINK_RE.test(v))) return "Company cannot contain links or HTML.";
      return;
    case "topic":
      if (!v) return "Please choose a topic.";
      if (!(TOPICS as readonly string[]).includes(v)) return "Please choose a topic from the list.";
      return;
    case "otherTopic": {
      if ((all?.topic ?? "").trim() !== OTHER_TOPIC) return;
      if (!v) return "Please tell us your topic.";
      if (v.length < LIMITS.otherTopic[0]) return "Your topic must be at least 3 characters.";
      if (v.length > LIMITS.otherTopic[1]) return "Your topic must be 60 characters or fewer.";
      return textProblem(v, "Your topic", 1);
    }
    case "companyCount":
      if (!v) return "Please choose your company size.";
      if (!(COMPANY_COUNTS as readonly string[]).includes(v)) return "Please choose a company size from the list.";
      return;
    case "message":
      if (!v) return "Please write your message.";
      if (v.length < LIMITS.message[0]) return "Please write at least 10 characters.";
      if (v.length > LIMITS.message[1]) return "Message must be 1,000 characters or fewer.";
      return textProblem(v, "Your message", 2);
  }
}

export function validateAll(values: Partial<ContactValues>): ContactErrors {
  const errors: ContactErrors = {};
  for (const f of FIELD_ORDER) {
    const e = validateField(f, values[f] ?? "", values);
    if (e) errors[f] = e;
  }
  return errors;
}
