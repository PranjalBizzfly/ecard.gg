import { test } from "node:test";
import assert from "node:assert/strict";
import { validateAll, validateField, type ContactValues } from "../src/lib/contact-validation";
import { SALESFORGE_FORMS } from "../src/lib/salesforge/forms";
import { buildLeadBody } from "../src/lib/salesforge/send";

test("topic, otherTopic and company size reach the CRM body for every contact-style form", () => {
  const lead = { ...OK, topic: "Other", otherTopic: "Event badge printing", phone: "+91 9876543210" };
  for (const id of ["contact", "contact-sales", "sales-enquiry", "deal-enquiry"]) {
    const body = buildLeadBody({ id, ...SALESFORGE_FORMS[id] }, lead);
    assert.equal(body.topic, "Other", id);
    assert.equal(body.otherTopic, "Event badge printing", id);
    assert.equal(body.companyCount, "11 To 50 People", id);
  }
});

const OK: ContactValues = { name: "Asha Rao", email: "asha@example.com", country: "IN", phone: "9876543210", company: "Acme", topic: "Sales And Pricing", otherTopic: "", companyCount: "11 To 50 People", message: "Please call me after six." };
const msg = (message: string) => validateField("message", message, OK);

test("a complete valid form passes", () => assert.deepEqual(validateAll(OK), {}));

test("topic must come from the list, and Other asks for your own topic", () => {
  assert.ok(validateField("topic", "", OK));
  assert.ok(validateField("topic", "Free iPhone", OK));
  const other = { ...OK, topic: "Other" };
  assert.ok(validateField("otherTopic", "", other), "empty other topic");
  assert.ok(validateField("otherTopic", "ab", other), "too short");
  assert.ok(validateField("otherTopic", "<b>Hi</b> there", other), "html");
  assert.ok(validateField("otherTopic", "visit spam.com", other), "link");
  assert.ok(validateField("otherTopic", "aaaaaaaa", other), "meaningless");
  assert.equal(validateField("otherTopic", "Event badge printing", other), undefined);
  assert.equal(validateField("otherTopic", "", OK), undefined, "not needed for other topics");
});

test("company size must come from the list", () => {
  assert.ok(validateField("companyCount", "", OK));
  assert.ok(validateField("companyCount", "9999", OK));
  assert.equal(validateField("companyCount", "Just Me", OK), undefined);
});

test("message: length, tags, links, characters and meaningless text", () => {
  assert.ok(msg("short"));
  assert.ok(msg("word ".repeat(250)), "over 1000");
  assert.ok(msg("Hello <script>alert(1)</script> world"));
  assert.ok(msg("Check https://spam.example now please"));
  assert.ok(msg("Visit www.spam.com for deals today"));
  assert.ok(msg("Buy cheap pills at deals.xyz today"));
  assert.ok(msg("asdfgh asdfgh asdfgh"));
  assert.ok(msg("aaaaaaaaaaaaaa"));
  assert.ok(msg("12345 67890 12345"));
  assert.ok(msg("Hello there \u0007 friend"));
  assert.equal(msg("Please call me on Monday about pricing."), undefined);
  assert.equal(msg("Mail me at asha@example.com about the Enterprise plan."), undefined);
  assert.equal(msg("मुझे कीमत के बारे में जानकारी चाहिए"), undefined);
});

test("validateAll reports each bad field", () => {
  const e = validateAll({ ...OK, topic: "", companyCount: "", message: "x" });
  assert.ok(e.topic && e.companyCount && e.message);
});

const phone = (country: string, v: string) => validateField("phone", v, { ...OK, country });

test("phone: India takes 10 digits starting with 6 to 9, and a wrong first digit shows at once", () => {
  for (const d of "6789") assert.equal(phone("IN", d + "876543210"), undefined);
  for (const d of "012345") assert.equal(phone("IN", d), "Indian mobile numbers must start with 6, 7, 8, or 9.");
  assert.equal(phone("IN", "35435264564"), "Indian mobile numbers must start with 6, 7, 8, or 9.");
  assert.match(phone("IN", "987654321") ?? "", /10 digits. You entered 9/);
});

test("phone: US, Canada, UK, Australia and UAE first digits and lengths", () => {
  assert.equal(phone("US", "2125550123"), undefined);
  assert.match(phone("US", "1125550123") ?? "", /can't start with 0 or 1/);
  assert.match(phone("CA", "0") ?? "", /Canada can't start with 0 or 1/);
  assert.equal(phone("GB", "7911123456"), undefined);
  assert.match(phone("GB", "2071234567") ?? "", /start with 7/);
  assert.equal(phone("AU", "412345678"), undefined);
  assert.match(phone("AU", "212345678") ?? "", /start with 4/);
  assert.equal(phone("AE", "501234567"), undefined);
  assert.match(phone("AE", "50123456") ?? "", /9 digits/);
  assert.equal(phone("DE", "15123456789"), undefined, "other countries: length only");
});

test("phone: switching country re-checks the same digits", () => {
  assert.equal(phone("IN", "7911123456"), undefined);
  assert.equal(phone("GB", "7911123456"), undefined);
  assert.match(phone("AU", "7911123456") ?? "", /start with 4/);
});

test("phone input keeps digits only, drops a pasted dial code or leading 0, and blocks extra digits", async () => {
  const { cleanPhone } = await import("../src/content/countries");
  assert.equal(cleanPhone("IN", "+91 98765-43210"), "9876543210");
  assert.equal(cleanPhone("GB", "07911 123456"), "7911123456");
  assert.equal(cleanPhone("IN", "987654321099"), "9876543210");
  assert.equal(cleanPhone("AE", "+971 50 123 4567"), "501234567");
});
