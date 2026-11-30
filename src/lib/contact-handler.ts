import { after } from "next/server";
import { FIELD_ORDER, validateAll, type ContactValues } from "@/lib/contact-validation";
import { countryByIso } from "@/content/countries";
import { SALESFORGE_FORMS } from "@/lib/salesforge/forms";
import { sendLeadToSalesforge, type LeadContext, type SendOptions } from "@/lib/salesforge/send";

const str = (v: unknown, n: number) => (typeof v === "string" ? v.slice(0, n) : undefined);

/** Reads the browser's page/UTM data; everything is optional and cut to size. */
function readContext(raw: unknown): LeadContext {
  if (!raw || typeof raw !== "object") return {};
  const t = raw as { page?: Record<string, unknown>; utm?: Record<string, unknown> };
  const utm: Record<string, string | undefined> = {};
  for (const k of ["source", "medium", "campaign", "term", "content"]) utm[k] = str(t.utm?.[k], 200);
  return { page: { url: str(t.page?.url, 2000), title: str(t.page?.title, 200) }, utm };
}

/**
 * Receives contact/lead form submissions and runs the same checks as the browser.
 * For forms listed in src/lib/salesforge/forms.ts, the lead is sent to Salesforge after
 * the visitor has their answer, so the visitor never waits for it.
 * `sendOptions` lets tests inject fetch, env and a logger.
 */
export function makeContactHandler(sendOptions: SendOptions = {}, schedule: (task: () => Promise<unknown>) => void = after) {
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
    if (formId && SALESFORGE_FORMS[formId]) {
      const context = readContext(input.tracking);
      schedule(() => sendLeadToSalesforge(formId, { ...values, phone }, context, sendOptions));
    }
    return Response.json({ ok: true, phone });
  };
}

