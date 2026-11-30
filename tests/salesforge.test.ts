import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { SALESFORGE_FORMS, type SalesforgeForm } from "../src/lib/salesforge/forms";
import { normalisePhone, sendLeadToSalesforge, signWebhook, type Logger } from "../src/lib/salesforge/send";
import { makeContactHandler } from "../src/lib/contact-handler";

type Call = { url: string; headers: Record<string, string>; body: Record<string, unknown>; raw: string };

function mockFetch(statuses: (number | "throw")[] = [201]) {
  const calls: Call[] = [];
  let i = 0;
  const fn = (async (url: string, init: RequestInit) => {
    const s = statuses[Math.min(i++, statuses.length - 1)];
    calls.push({ url, headers: init.headers as Record<string, string>, body: JSON.parse(init.body as string), raw: init.body as string });
    if (s === "throw") throw new Error("network");
    return new Response("{}", { status: s });
  }) as unknown as typeof fetch;
  return { fn, calls };
}
function mockLogger() {
  const lines: string[] = [];
  const logger: Logger = { warn: (m) => lines.push(`warn ${m}`), error: (m) => lines.push(`error ${m}`), info: (m) => lines.push(`info ${m}`) };
  return { logger, lines };
}
const fast = { timeoutMs: 200, delaysMs: [1, 1, 1] };
const SECRET = `whsec_${Buffer.from("test-secret-key-32-bytes-long!!!").toString("base64")}`;
const VALID = { name: "Asha Rao", email: "asha@example.com", country: "IN", phone: "9876543210", company: "Acme", message: "Please call me after six." };

function post(handler: ReturnType<typeof makeContactHandler>, body: Record<string, unknown>) {
  return handler(new Request("http://x/api/contact", { method: "POST", body: JSON.stringify(body) }));
}
function handlerWith(fetchFn: typeof fetch, env: Record<string, string>, logger: Logger) {
  const tasks: Promise<unknown>[] = [];
  const h = makeContactHandler({ ...fast, fetch: fetchFn, env, logger }, (t) => { tasks.push(t()); });
  return { h, tasks };
}

test("1. every sent form builds the standard body and calls its listener once", async () => {
  for (const id of Object.keys(SALESFORGE_FORMS)) {
    const { fn, calls } = mockFetch();
    const { logger } = mockLogger();
    const { h, tasks } = handlerWith(fn, { SALESFORGE_INBOUND_URL: "https://sf.test/hook" }, logger);
    const res = await post(h, { ...VALID, formId: id, unlisted: "x", tracking: { page: { url: "https://s/p", title: "P" }, utm: { source: "google" } } });
    assert.equal(res.status, 200);
    await Promise.all(tasks);
    assert.equal(calls.length, 1, id);
    const b = calls[0].body;
    assert.equal(b.name, "Asha Rao");
    assert.equal(b.phone, "+919876543210");
    assert.equal(b.email, "asha@example.com");
    assert.equal(b.notes, "Please call me after six.");
    assert.equal(b.company, "Acme");
    assert.deepEqual(b.form, { id, name: SALESFORGE_FORMS[id].name });
    assert.deepEqual(b.utm, { source: "google" });
    assert.equal(b.unlisted, undefined);
    assert.match(String(b.external_id), /^[0-9a-f-]{36}$/);
  }
});

test("2. fixed product is sent as is; field product takes the visitor's choice", async () => {
  const { fn, calls } = mockFetch();
  const env = { SALESFORGE_INBOUND_URL: "https://sf.test/hook" };
  await sendLeadToSalesforge("contact-sales", { ...VALID, phone: "+919876543210" }, {}, { ...fast, fetch: fn, env, logger: mockLogger().logger });
  assert.equal(calls[0].body.product, "Enterprise");
  const forms: Record<string, SalesforgeForm> = { f: { name: "F", fields: { name: "name", phone: "phone" }, product: { field: "plan", options: ["Pro"] } } };
  await sendLeadToSalesforge("f", { name: "A B", phone: "+911234567890", plan: "Pro" }, {}, { ...fast, fetch: fn, env, forms, logger: mockLogger().logger });
  assert.equal(calls[1].body.product, "Pro");
});

const routed: Record<string, SalesforgeForm> = { booking: { name: "Booking", fields: { name: "name", phone: "phone", email: "email" }, extras: ["email2"], route: "BOOKING" } };

test("3. a routed form uses its route URL and that route's secret", async () => {
  const { fn, calls } = mockFetch();
  const routeSecret = `whsec_${Buffer.from("route-secret-key-32-bytes-long!!").toString("base64")}`;
  const settings = { default: { url: "https://sf.test/default", secret: SECRET }, routes: { BOOKING: { url: "https://sf.test/booking", secret: routeSecret } } };
  const r = await sendLeadToSalesforge("booking", { name: "A B", phone: "+911234567890" }, {}, { ...fast, fetch: fn, settings, forms: routed, logger: mockLogger().logger });
  assert.equal(r.listener, "BOOKING");
  assert.equal(calls[0].url, "https://sf.test/booking");
  const h = calls[0].headers;
  assert.equal(h["webhook-signature"], signWebhook(routeSecret, h["webhook-id"], Number(h["webhook-timestamp"]), calls[0].raw));
  assert.notEqual(h["webhook-signature"], signWebhook(SECRET, h["webhook-id"], Number(h["webhook-timestamp"]), calls[0].raw));
});

test("4. missing route URL falls back to default; no URL at all logs NOT delivered", async () => {
  const { fn, calls } = mockFetch();
  const { logger, lines } = mockLogger();
  const settings = { default: { url: "https://sf.test/default" }, routes: { BOOKING: {} } };
  const r = await sendLeadToSalesforge("booking", { name: "A B", phone: "+911234567890" }, {}, { ...fast, fetch: fn, settings, forms: routed, logger });
  assert.equal(r.fallback, true);
  assert.equal(r.listener, "default");
  assert.equal(calls[0].url, "https://sf.test/default");
  assert.equal(lines.filter((l) => l.includes("BOOKING is not set")).length, 1);

  const none = mockLogger();
  const r2 = await sendLeadToSalesforge("contact", VALID, {}, { ...fast, fetch: fn, env: {}, logger: none.logger });
  assert.equal(r2.delivered, false);
  assert.equal(r2.listener, null);
  assert.ok(none.lines.some((l) => l.startsWith("error Salesforge lead NOT delivered ")));
});

test("5. an extra named like a lead key is sent as form_<name>", async () => {
  const { fn, calls } = mockFetch();
  const forms: Record<string, SalesforgeForm> = { f: { name: "F", fields: { name: "name", phone: "phone" }, extras: ["email"] } };
  await sendLeadToSalesforge("f", { name: "A B", phone: "+911234567890", email: "x@y.z" }, {}, { ...fast, fetch: fn, env: { SALESFORGE_INBOUND_URL: "https://sf.test" }, forms, logger: mockLogger().logger });
  assert.equal(calls[0].body.form_email, "x@y.z");
  assert.equal(calls[0].body.email, undefined);
});

test("6. a skipped form (e.g. speak-up) and a form without formId send nothing", async () => {
  const { fn, calls } = mockFetch();
  const { h, tasks } = handlerWith(fn, { SALESFORGE_INBOUND_URL: "https://sf.test" }, mockLogger().logger);
  assert.equal((await post(h, { ...VALID, formId: "speak-up" })).status, 200);
  assert.equal((await post(h, { ...VALID })).status, 200);
  await Promise.all(tasks);
  assert.equal(calls.length, 0);
});

test("7. signature headers verify; token mode sends Bearer + webhook-id", async () => {
  // Official Standard Webhooks example vector.
  assert.equal(
    signWebhook("whsec_MfKQ9r8GKYqrTwjUPD8ILPZIo2LaLaSw", "msg_p5jXN8AQM9LWM0D4loKWxJek", 1614265330, '{"test": 2432232314}'),
    "v1,g0hM9SsE+OTPJTGt/tmIKtSyZlE3uFJELVlNIOLJ1OE=",
  );
  const { fn, calls } = mockFetch();
  await sendLeadToSalesforge("contact", VALID, {}, { ...fast, fetch: fn, env: { SALESFORGE_INBOUND_URL: "https://sf.test", SALESFORGE_INBOUND_SECRET: SECRET }, logger: mockLogger().logger });
  const h = calls[0].headers;
  const key = Buffer.from(SECRET.slice(6), "base64");
  const expected = createHmac("sha256", key).update(`${h["webhook-id"]}.${h["webhook-timestamp"]}.${calls[0].raw}`).digest("base64");
  assert.equal(h["webhook-signature"], `v1,${expected}`);
  assert.ok(Math.abs(Number(h["webhook-timestamp"]) - Date.now() / 1000) < 300);

  await sendLeadToSalesforge("contact", VALID, {}, { ...fast, fetch: fn, env: { SALESFORGE_INBOUND_URL: "https://sf.test", SALESFORGE_INBOUND_TOKEN: "tok" }, logger: mockLogger().logger });
  assert.equal(calls[1].headers.authorization, "Bearer tok");
  assert.match(calls[1].headers["webhook-id"], /^lead_/);
  assert.equal(calls[1].headers["webhook-signature"], undefined);
});

test("8. 5xx retries with the same webhook-id; 401 is not retried and is logged in full", async () => {
  const env = { SALESFORGE_INBOUND_URL: "https://sf.test" };
  const a = mockFetch([503, 500, 201]);
  const r = await sendLeadToSalesforge("contact", VALID, {}, { ...fast, fetch: a.fn, env, logger: mockLogger().logger });
  assert.equal(r.delivered, true);
  assert.equal(a.calls.length, 3);
  assert.equal(new Set(a.calls.map((c) => c.headers["webhook-id"])).size, 1);

  const b = mockFetch([401]);
  const { logger, lines } = mockLogger();
  const r2 = await sendLeadToSalesforge("contact", VALID, {}, { ...fast, fetch: b.fn, env, logger });
  assert.equal(r2.delivered, false);
  assert.equal(b.calls.length, 1);
  const line = lines.find((l) => l.startsWith("error Salesforge lead NOT delivered "))!;
  const logged = JSON.parse(line.slice("error Salesforge lead NOT delivered ".length));
  assert.equal(logged.formId, "contact");
  assert.equal(logged.status, 401);
  assert.equal(logged.body.name, "Asha Rao");
});

test("9. Salesforge failing does not break the form submit, and the send was attempted", async () => {
  const { fn, calls } = mockFetch(["throw"]);
  const { h, tasks } = handlerWith(fn, { SALESFORGE_INBOUND_URL: "https://sf.test" }, mockLogger().logger);
  const res = await post(h, { ...VALID, formId: "contact" });
  assert.equal(res.status, 200);
  assert.equal((await res.json()).ok, true);
  await Promise.all(tasks);
  assert.equal(calls.length, 4);
});

test("10. phone rules", () => {
  assert.equal(normalisePhone("098765 43210", "+91"), "+919876543210");
  assert.equal(normalisePhone("0091 98765 43210", "+91"), "+919876543210");
  assert.equal(normalisePhone("+91 98765-43210"), "+919876543210");
  assert.equal(normalisePhone("919876543210", "+91"), "+919876543210");
  assert.equal(normalisePhone("98765 43210"), "9876543210");
});
