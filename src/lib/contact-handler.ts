import { FIELD_ORDER, validateAll, type ContactValues } from "@/lib/contact-validation";
import { countryByIso } from "@/content/countries";
import { SALESFORGE_FORMS } from "@/lib/salesforge/forms";
import type { SendOptions } from "@/lib/salesforge/send";
import { NOT_DELIVERED, deliver, readContext } from "@/lib/deliver";

/**
 * Receives contact/lead form submissions and runs the same checks as the browser.
 * `ok: true` is returned only when the CRM confirmed delivery. Forms with no destination in
 * src/lib/salesforge/forms.ts are never reported as sent; the visitor gets the email fallback.
 * `sendOptions` lets tests inject fetch, env and a logger.
 */
export function makeContactHandler(sendOptions: SendOptions = {}) {
  return async function POST(request: Request) {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return Response.json({ ok: false, errors: { form: "Invalid request." } }, { status: 400 });
    }
    if (!body || typeof body !== "object") {
      return Response.json({ ok: false, errors: { form: "Invalid request." } }, { status: 400 });
    }
    const input = body as Record<string, unknown>;
    const values = Object.fromEntries(
      FIELD_ORDER.map((f) => [f, typeof input[f] === "string" ? (input[f] as string).trim() : ""]),
    ) as ContactValues;

    const errors = validateAll(values);
    if (Object.keys(errors).length) {
      return Response.json({ ok: false, errors }, { status: 422 });
    }
    const country = countryByIso(values.country)!;
    const phone = `${country.dial} ${values.phone}`;

    const formId = typeof input.formId === "string" ? input.formId : "";
    const delivered = !!SALESFORGE_FORMS[formId] && (await deliver(formId, { ...values, phone }, readContext(input.tracking), sendOptions));
    if (!delivered) return Response.json({ ok: false, errors: { form: NOT_DELIVERED } }, { status: 502 });
    return Response.json({ ok: true, phone });
  };
}
