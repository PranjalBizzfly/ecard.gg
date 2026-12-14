import { DEMO } from "@/content/demo";
import { countryByIso } from "@/content/countries";
import { DEMO_FIELDS, validateDemo, type DemoValues } from "@/lib/demo-validation";
import { formatIn, wallTime, zonedToUtc } from "@/lib/tz";
import type { SendOptions } from "@/lib/salesforge/send";
import { NOT_DELIVERED, deliver, readContext } from "@/lib/deliver";

/** Book a Demo submissions. The server works out both times itself from the business-time slot. */
export function makeDemoHandler(sendOptions: SendOptions = {}, now: () => Date = () => new Date()) {
  return async function POST(request: Request) {
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body || typeof body !== "object") return Response.json({ ok: false, errors: { form: "Invalid request." } }, { status: 400 });
    const v = Object.fromEntries(DEMO_FIELDS.map((f) => [f, typeof body[f] === "string" ? (body[f] as string).trim() : ""])) as DemoValues;
    const errors = validateDemo(v, now());
    if (Object.keys(errors).length) return Response.json({ ok: false, errors }, { status: 422 });

    const at = zonedToUtc(v.date, v.time, DEMO.timeZone);
    const local = wallTime(at, v.timeZone);
    const business = `${formatIn(at, DEMO.timeZone, true)} (${DEMO.timeZone})`;
    const visitor = `${formatIn(at, v.timeZone, true)} (${v.timeZone})`;
    const lead = {
      name: v.name, email: v.email, company: v.company,
      phone: `${countryByIso(v.country)!.dial} ${v.phone}`,
      message: [`Demo requested for ${business}.`, `Visitor's time: ${visitor}.`, v.notes && `Notes: ${v.notes}`].filter(Boolean).join("\n"),
      business_slot: `${v.date} ${v.time}`, business_timezone: DEMO.timeZone,
      visitor_slot: `${local.date} ${local.time}`, visitor_timezone: v.timeZone,
    };
    if (!(await deliver("book-demo", lead, readContext(body.tracking), sendOptions))) {
      return Response.json({ ok: false, errors: { form: NOT_DELIVERED } }, { status: 502 });
    }
    return Response.json({ ok: true, business, visitor });
  };
}
