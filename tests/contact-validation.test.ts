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
