/**
 * Lead forms sent to Salesforge. One entry per sent form; adding a form later means
 * adding one entry here and passing its id to <ContactForm formId="…" />.
 *
 * Not sent (they share the ContactForm component but are not sales leads):
 * - media enquiries (/contact/media-enquiries): press, not a lead
 * - partner, become-a-partner, vendor and affiliate forms: applications, not leads
 * - support (/help-center/contact-support, /support/contact-support), feedback, complaints:
 *   support requests, not leads
 * - speak-up, ethics, workplace and whistleblower reports: confidential; must never
 *   reach a sales CRM
 * Not forms: sample scan, time-saved calculator, pricing table, search (nothing is submitted).
 *
 * All sent forms use the same ContactForm fields. `phone` arrives already in international
 * form ("+91 9876543210"), built by /api/contact from the chosen country code.
 */
export type ProductRule = { fixed: string } | { field: string; options: string[] } | { fromPage: true };

export interface SalesforgeForm {
  name: string;
  /** Our lead key → their form field name. */
  fields: Partial<Record<"name" | "first_name" | "last_name" | "phone" | "email" | "city" | "state" | "pincode" | "language" | "notes", string>>;
  /** Their field names passed through as extra keys. */
  extras?: string[];
  product?: ProductRule;
  /** Left out = default listener. */
  route?: string;
}

const CONTACT_FIELDS = { name: "name", phone: "phone", email: "email", notes: "message" } as const;

export const SALESFORGE_FORMS: Record<string, SalesforgeForm> = {
  contact: { name: "Contact", fields: CONTACT_FIELDS, extras: ["company", "topic", "otherTopic", "companyCount"] },
  "contact-sales": { name: "Contact sales", fields: CONTACT_FIELDS, extras: ["company", "topic", "otherTopic", "companyCount"], product: { fixed: "Enterprise" } },
  "sales-enquiry": { name: "Sales enquiry", fields: CONTACT_FIELDS, extras: ["company", "topic", "otherTopic", "companyCount"] },
  "book-demo": { name: "Book a demo", fields: CONTACT_FIELDS, extras: ["company", "business_slot", "business_timezone", "visitor_slot", "visitor_timezone"] },
  "deal-enquiry": { name: "Deal enquiry", fields: CONTACT_FIELDS, extras: ["company", "topic", "otherTopic", "companyCount"] },
};

/** Route names used above (each needs SALESFORGE_INBOUND_URL_<ROUTE> etc.). */
export const SALESFORGE_ROUTES = [...new Set(Object.values(SALESFORGE_FORMS).map((f) => f.route).filter(Boolean))] as string[];
