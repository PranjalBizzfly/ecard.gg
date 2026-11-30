/**
 * Sends Salesforge test leads through the real forms list and sender (no retries).
 *   npm run salesforge:test-lead -- --form contact
 *   npm run salesforge:test-lead -- --all
 *   npm run salesforge:test-lead -- --resend not-delivered.txt
 * Reads SALESFORGE_* from the environment or from .env if present. Exit 0 = all delivered.
 */
import { readFileSync } from "node:fs";
import { randomInt } from "node:crypto";
import { SALESFORGE_FORMS, type SalesforgeForm } from "../src/lib/salesforge/forms";
import { getSalesforgeSettings } from "../src/lib/salesforge/settings";
import { deliverLeadBody, sendLeadToSalesforge, type SendResult } from "../src/lib/salesforge/send";

const SITE = "ecard-kappa.vercel.app";
const args = process.argv.slice(2);
const opt = (k: string) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
const settings = getSalesforgeSettings();
const options = { retries: 0, settings };

function sample(id: string, form: SalesforgeForm): Record<string, string> {
  const digits = Array.from({ length: 10 }, (_, i) => (i === 0 ? randomInt(6, 10) : randomInt(0, 10))).join("");
  const v: Record<string, string> = {};
  const f = form.fields;
  if (f.name) v[f.name] = `Test Lead (${id})`;
  if (f.first_name) v[f.first_name] = "Test";
  if (f.last_name) v[f.last_name] = `Lead (${id})`;
  if (f.phone) v[f.phone] = `${settings.defaultCountryCode ?? ""}${digits}`;
  if (f.email) v[f.email] = "test.lead@example.com";
  if (f.notes) v[f.notes] = `Test from ${SITE}`;
  if (form.product && "field" in form.product) v[form.product.field] = form.product.options[0] ?? "";
  for (const x of form.extras ?? []) v[x] = "Sample";
  return v;
}

const line = (r: SendResult) => `${r.formId} · ${r.listener ?? "none"} · ${r.status ?? "-"} · ${r.delivered ? "delivered" : "NOT delivered"}`;

async function main() {
  const results: SendResult[] = [];
  const resend = opt("--resend");
  if (resend) {
    const text = readFileSync(resend, "utf8");
    const json = JSON.parse(text.slice(text.indexOf("{")));
    const body = json.body ?? json;
    results.push(await deliverLeadBody(body, options));
  } else {
    const ids = args.includes("--all") ? Object.keys(SALESFORGE_FORMS) : [opt("--form") ?? ""];
    for (const id of ids) {
      const form = SALESFORGE_FORMS[id];
      if (!form) { console.error(`Unknown form "${id}". Forms: ${Object.keys(SALESFORGE_FORMS).join(", ")}`); process.exit(1); }
      results.push(await sendLeadToSalesforge(id, sample(id, form), { page: { url: `https://${SITE}/test`, title: "Salesforge test lead" } }, options));
    }
  }
  for (const r of results) console.log(line(r));
  process.exit(results.length && results.every((r) => r.delivered) ? 0 : 1);
}
main();
