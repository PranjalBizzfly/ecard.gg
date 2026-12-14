/** Book a Demo rules, shared by the form and /api/demo. */
import { DEMO } from "@/content/demo";
import { validateField } from "./contact-validation";
import { addDays, isTimeZone, wallTime, weekday } from "./tz";

export type DemoField = "name" | "email" | "country" | "phone" | "company" | "notes" | "date" | "time" | "timeZone";
export type DemoValues = Record<DemoField, string>;
export type DemoErrors = Partial<Record<DemoField, string>>;
export const DEMO_FIELDS: DemoField[] = ["name", "email", "country", "phone", "company", "notes", "date", "time", "timeZone"];

const TYPOS: Record<string, string> = {
  "gmial.com": "gmail.com", "gmai.com": "gmail.com", "gamil.com": "gmail.com", "gnail.com": "gmail.com", "gmail.co": "gmail.com", "gmail.con": "gmail.com", "gmail.cm": "gmail.com",
  "yaho.com": "yahoo.com", "yahooo.com": "yahoo.com", "yahoo.con": "yahoo.com",
  "hotmial.com": "hotmail.com", "hotmai.com": "hotmail.com", "hotmail.con": "hotmail.com",
  "outlok.com": "outlook.com", "outloo.com": "outlook.com", "outlook.con": "outlook.com",
  "iclod.com": "icloud.com", "icloud.con": "icloud.com", "rediffmail.con": "rediffmail.com",
};
const DISPOSABLE = new Set(("mailinator.com guerrillamail.com guerrillamail.net sharklasers.com 10minutemail.com 10minutemail.net temp-mail.org tempmail.com tempmail.net tempmailo.com " +
  "yopmail.com yopmail.net trashmail.com trash-mail.com getnada.com nada.email dispostable.com maildrop.cc throwawaymail.com fakeinbox.com mintemail.com mohmal.com emailondeck.com " +
  "tempr.email discard.email mailnesia.com spamgourmet.com moakt.com burnermail.io temp-mail.io 33mail.com inboxkitten.com").split(" "));

/** The bookable window, judged by "today" in the business time zone. */
export function dateRange(now = new Date()) {
  const today = wallTime(now, DEMO.timeZone).date;
  return { min: addDays(today, 1), max: addDays(today, DEMO.maxDaysAhead) };
}

export function isBookable(date: string, now = new Date()) {
  const { min, max } = dateRange(now);
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && addDays(date, 0) === date && date >= min && date <= max && DEMO.days.includes(weekday(date));
}

export function validateDemoField(f: DemoField, v0: string, all: Partial<DemoValues>, now = new Date()): string | undefined {
  const v = (v0 ?? "").trim();
  switch (f) {
    case "name": {
      const e = validateField("name", v);
      if (e) return e;
      const letters = v.replace(/[^\p{L}]/gu, "").toLowerCase();
      if (letters.length < 2 || new Set(letters).size < 2 || /(\p{L})\1{3,}/iu.test(v) || /^(test|asdf|qwerty|abc|xyz|na|none)$/i.test(v)) return "Please enter your real name.";
      return;
    }
    case "email": {
      const e = validateField("email", v);
      if (e) return e;
      const at = v.lastIndexOf("@");
      const domain = v.slice(at + 1).toLowerCase();
      if (TYPOS[domain]) return `Did you mean ${v.slice(0, at)}@${TYPOS[domain]}?`;
      if (DISPOSABLE.has(domain)) return "Please use a permanent email address, not a temporary inbox.";
      return;
    }
    case "country":
      return validateField("country", v);
    case "phone": {
      const e = validateField("phone", v, all);
      if (e) return e;
      return /^(\d)\1+$/.test(v) ? "Please enter a real phone number." : undefined;
    }
    case "company":
      return validateField("company", v);
    case "notes":
      if (v.length > 1000) return "Notes must be 1,000 characters or fewer.";
      if (/<[a-z!/]/i.test(v)) return "Please remove HTML from your notes.";
      if (/(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|org|io|co|in|ru|xyz|info|biz)\b)/i.test(v)) return "Please remove links from your notes.";
      return;
    case "date":
      if (!v) return "Please choose a date.";
      return isBookable(v, now) ? undefined : "Choose a Monday to Saturday date from the calendar.";
    case "time":
      if (!v) return "Please choose a time.";
      return DEMO.slots.includes(v) ? undefined : "Please choose one of the listed times.";
    case "timeZone":
      return isTimeZone(v) ? undefined : "Please choose a valid time zone.";
  }
}

export function validateDemo(values: Partial<DemoValues>, now = new Date()): DemoErrors {
  const errors: DemoErrors = {};
  for (const f of DEMO_FIELDS) {
    const e = validateDemoField(f, values[f] ?? "", values, now);
    if (e) errors[f] = e;
  }
  return errors;
}
