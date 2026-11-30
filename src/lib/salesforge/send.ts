import { createHmac, randomUUID } from "node:crypto";
import { SALESFORGE_FORMS, SALESFORGE_ROUTES, type SalesforgeForm } from "./forms";
import { getSalesforgeSettings, type ListenerSettings, type SalesforgeSettings } from "./settings";

/**
 * Sends one lead to a Salesforge inbound webhook in the Salesforge standard format.
 * Server-only: it may read secrets. Never throws.
 *
 * Retries are held in memory: a restart or deploy during the retry window loses them,
 * and on serverless the full window (1 try + 3 retries after 1 s, 5 s, 30 s, each up to
 * 10 s) can outlast the function's time limit. The contact route lowers the retries to
 * fit Vercel's limit. A lead that is not delivered is logged in full (see below).
 */

export interface LeadContext { page?: { url?: string; title?: string }; utm?: Record<string, string | undefined> }
export interface Logger { warn(msg: string): void; error(msg: string): void; info(msg: string): void }
export interface SendOptions {
  retries?: number;
  timeoutMs?: number;
  delaysMs?: number[];
  fetch?: typeof fetch;
  settings?: SalesforgeSettings | (() => SalesforgeSettings);
  env?: Record<string, string | undefined>;
  logger?: Logger;
  forms?: Record<string, SalesforgeForm>;
}
export interface SendResult {
  delivered: boolean;
  status: number | null;
  body: Record<string, unknown> | null;
  webhookId: string | null;
  formId: string;
  listener: string | null;
  fallback: boolean;
}

const LEAD_KEYS = ["name", "first_name", "last_name", "phone", "email", "city", "state", "pincode", "language", "notes", "product", "external_id"];
const RESERVED = new Set([...LEAD_KEYS, "form", "page", "utm"]);
const SECRET_RE = /pass(word)?|card|cvv|cvc|otp|token|secret|pin$|file|upload/i;
const UTM_KEYS = ["source", "medium", "campaign", "term", "content"];
const warned = new Set<string>();

const cut = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : typeof v === "number" ? String(v).slice(0, n) : "");

/** Phone rules from the Salesforge contract. */
export function normalisePhone(raw: string, defaultCode?: string): string {
  let p = (raw ?? "").replace(/[\s\-.()]/g, "");
  if (!p) return "";
  if (p.startsWith("+")) return p;
  if (p.startsWith("00")) return `+${p.slice(2)}`;
  if (!defaultCode) return p;
  const code = defaultCode.replace(/\D/g, "");
  if (p.startsWith("0")) p = p.slice(1);
  if (p.startsWith(code) && p.length - code.length >= 8) return `+${p}`;
  return `+${code}${p}`;
}

/** Builds the standard body for one form. Returns null for an unknown form. */
export function buildLeadBody(form: { id: string } & SalesforgeForm, submitted: Record<string, unknown>, context: LeadContext = {}, defaultCode?: string) {
  const body: Record<string, unknown> = {};
  for (const [key, field] of Object.entries(form.fields)) {
    const v = cut(submitted[field!], key === "notes" ? 4000 : 200);
    if (v) body[key] = key === "phone" ? normalisePhone(v, defaultCode) : v;
  }
  for (const field of form.extras ?? []) {
    if (SECRET_RE.test(field)) continue;
    const v = cut(submitted[field], 200);
    if (v) body[RESERVED.has(field) ? `form_${field}` : field] = v;
  }
  const p = form.product;
  const product = !p ? "" : "fixed" in p ? p.fixed : "field" in p ? cut(submitted[p.field], 200) : cut(context.page?.title, 200);
  if (product) body.product = product;
  body.external_id = randomUUID();
  body.form = { id: form.id, name: form.name };
  const url = cut(context.page?.url, 2000), title = cut(context.page?.title, 200);
  if (url || title) body.page = { ...(url && { url }), ...(title && { title }) };
  const utm = Object.fromEntries(UTM_KEYS.map((k) => [k, cut(context.utm?.[k], 200)]).filter(([, v]) => v));
  if (Object.keys(utm).length) body.utm = utm;
  return body;
}

/** Standard Webhooks signature, signed by hand (no library installed): v1,<base64 HMAC-SHA256>. */
export function signWebhook(secret: string, id: string, timestamp: number, payload: string): string {
  const key = Buffer.from(secret.replace(/^whsec_/, ""), "base64");
  return `v1,${createHmac("sha256", key).update(`${id}.${timestamp}.${payload}`).digest("base64")}`;
}

function warnOnce(logger: Logger, key: string, msg: string) {
  if (warned.has(key)) return;
  warned.add(key);
  logger.warn(msg);
}

/** Picks the listener for a form: its route if that URL is set, else default, else none. */
function pickListener(form: SalesforgeForm, s: SalesforgeSettings, logger: Logger, formId: string) {
  if (form.route) {
    const r = s.routes[form.route];
    if (r?.url) return { name: form.route, cfg: r, fallback: false };
    if (s.default.url) {
      warnOnce(logger, `route:${form.route}`, `Salesforge: SALESFORGE_INBOUND_URL_${form.route} is not set; form "${formId}" uses the default listener.`);
      return { name: "default", cfg: s.default, fallback: true };
    }
  } else if (s.default.url) return { name: "default", cfg: s.default, fallback: false };
  warnOnce(logger, "none", "Salesforge: no inbound URL is set (SALESFORGE_INBOUND_URL); leads are logged as NOT delivered.");
  return null;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const retryable = (status: number) => status === 408 || status === 429 || status >= 500;

/** Posts an already-built body to its form's listener. Used by the sender and by --resend. */
export async function deliverLeadBody(body: Record<string, unknown>, options: SendOptions = {}): Promise<SendResult> {
  const logger = options.logger ?? console;
  const forms = options.forms ?? SALESFORGE_FORMS;
  const formId = String((body.form as { id?: string } | undefined)?.id ?? "");
  const webhookId = `lead_${body.external_id}`;
  const result: SendResult = { delivered: false, status: null, body, webhookId, formId, listener: null, fallback: false };
  try {
    const form = forms[formId];
    if (!form) { logger.error(`Salesforge: unknown form id "${formId}"; nothing sent.`); return result; }
    const settings = typeof options.settings === "function" ? options.settings()
      : options.settings ?? getSalesforgeSettings(options.env ?? process.env, SALESFORGE_ROUTES);
    const chosen = pickListener(form, settings, logger, formId);
    if (!chosen) return notDelivered(result, logger);
    result.listener = chosen.name;
    result.fallback = chosen.fallback;

    const payload = JSON.stringify(body);
    const fetchFn = options.fetch ?? fetch;
    const retries = options.retries ?? 3;
    const delays = options.delaysMs ?? [1000, 5000, 30000];
    for (let attempt = 0; attempt <= retries; attempt++) {
      if (attempt > 0) await sleep(delays[Math.min(attempt - 1, delays.length - 1)] ?? 0);
      const headers = authHeaders(chosen.cfg, webhookId, payload);
      let status: number | null = null;
      let text = "";
      try {
        const res = await fetchFn(chosen.cfg.url!, { method: "POST", headers, body: payload, signal: AbortSignal.timeout(options.timeoutMs ?? 10000) });
        status = res.status;
        text = await res.text().catch(() => "");
      } catch {
        status = null; // network error or timeout: retry
      }
      result.status = status;
      if (status !== null && (status === 409 || (status >= 200 && status < 300))) {
        result.delivered = true;
        if (status === 202 && /"status"\s*:\s*"test"/.test(text)) logger.info(`Salesforge: lead ${webhookId} received in test mode.`);
        if (status === 202 && /"status"\s*:\s*"needs_review"/.test(text)) logger.warn(`Salesforge: lead ${webhookId} needs review (name or phone missing).`);
        return result;
      }
      if (status !== null && !retryable(status)) break;
    }
    return notDelivered(result, logger);
  } catch {
    return notDelivered(result, logger);
  }
}

function authHeaders(cfg: ListenerSettings, webhookId: string, payload: string): Record<string, string> {
  const headers: Record<string, string> = { "content-type": "application/json", "webhook-id": webhookId };
  if (cfg.secret) {
    const ts = Math.floor(Date.now() / 1000); // fresh on every try
    headers["webhook-timestamp"] = String(ts);
    headers["webhook-signature"] = signWebhook(cfg.secret, webhookId, ts, payload);
  } else if (cfg.token) {
    headers.authorization = `Bearer ${cfg.token}`;
  }
  return headers;
}

/**
 * Logs a lead that was not delivered, in full, so it can be resent with
 * `npm run salesforge:test-lead -- --resend <file>`. This line holds the visitor's
 * personal data: keep access to the logs restricted.
 */
function notDelivered(result: SendResult, logger: Logger): SendResult {
  const { formId, listener, status, webhookId, body } = result;
  logger.error(`Salesforge lead NOT delivered ${JSON.stringify({ formId, listener, status, webhookId, body })}`);
  return result;
}

/** Builds and sends one lead for a form. Never throws. */
export async function sendLeadToSalesforge(formId: string, submitted: Record<string, unknown>, context: LeadContext = {}, options: SendOptions = {}): Promise<SendResult> {
  const logger = options.logger ?? console;
  const forms = options.forms ?? SALESFORGE_FORMS;
  const form = forms[formId];
  if (!form) {
    logger.error(`Salesforge: unknown form id "${formId}"; nothing sent.`);
    return { delivered: false, status: null, body: null, webhookId: null, formId, listener: null, fallback: false };
  }
  try {
    const settings = typeof options.settings === "function" ? options.settings()
      : options.settings ?? getSalesforgeSettings(options.env ?? process.env, SALESFORGE_ROUTES);
    const body = buildLeadBody({ id: formId, ...form }, submitted, context, settings.defaultCountryCode);
    if (!body.phone) logger.warn(`Salesforge: form "${formId}" lead has no phone; it will land in "needs review".`);
    return await deliverLeadBody(body, { ...options, settings, forms });
  } catch {
    logger.error(`Salesforge: could not build a lead for form "${formId}".`);
    return { delivered: false, status: null, body: null, webhookId: null, formId, listener: null, fallback: false };
  }
}
