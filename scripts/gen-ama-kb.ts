/* Generates public/docs/ama-knowledge-base.md, the Ask Me Anything knowledge base, from the site's own content.
   Run: npm run ama-kb  (re-run after changing prices, plans, pages or policies).

   Every fact comes from a content module (site.ts, the page registry, recognition.ts, fair-price.ts, demo.ts,
   campaigns.ts, the contact form rules or the integrations directory). The script stops with an error if a page
   or section it relies on is missing, so the document can never silently fall out of step with the site. */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { ALL_PAGES, getPage, pathFor } from "../src/content/registry";
import {
  AI_MODELS, AI_PROVIDERS_FAQ, BASE_FEATURES, EMAIL_PROVIDERS, PLANS, PRICING_NOTES, ROLES, SITE, SOCIAL, VERIFIED_FAQS, WA_LANGUAGES,
} from "../src/content/site";
import type { FAQ, PageDef, Section } from "../src/content/types";
import { AMA_KB, AMA_KB_FALLBACK, AMA_KB_SYNONYMS } from "../src/content/ama-kb";
import { AMA_STEPS, AMA_TOPICS, AMA_LIMITS } from "../src/content/ama";
import { DEMO } from "../src/content/demo";
import { OFFERS } from "../src/content/offers";
import { COUNTRIES, DISCOUNTS_APPROVED, GDP_SOURCE, TIERS, rateText } from "../src/content/fair-price";
import { platforms, recognitionThemes, verifiedAwards } from "../src/content/recognition";
import { COMPANY_COUNTS, LIMITS as CONTACT_LIMITS, TOPICS as CONTACT_TOPICS } from "../src/lib/contact-validation";
import { CATEGORY_DEFS, DIRECTORY } from "../src/content/integrations-directory";

const OUT = "public/docs/ama-knowledge-base.md";
const ORIGIN = SITE.appUrl.replace(/\/+$/, "");
const today = new Date().toISOString().slice(0, 10);

/* ---------- helpers ---------- */
const url = (p: PageDef | string) => `${ORIGIN}${typeof p === "string" ? p : p.slug ? `/${p.slug}` : "/"}`;
const link = (p: PageDef) => `[${p.title}](${url(p)})`;
const cell = (s: string) => s.replace(/\|/g, "\\|").replace(/\n/g, " ");
const table = (headers: string[], rows: string[][]) =>
  `| ${headers.map(cell).join(" | ")} |\n| ${headers.map(() => "---").join(" | ")} |\n${rows.map((r) => `| ${r.map(cell).join(" | ")} |`).join("\n")}\n`;
const bullets = (items: string[]) => items.map((i) => `- ${i}`).join("\n") + "\n";
const list = (xs: readonly string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

/** A page by its current slug, or by its original route key. Throws when it is missing. */
function page(slug: string): PageDef {
  const p = getPage(slug) ?? getPage(pathFor(slug).replace(/^\//, ""));
  if (!p) throw new Error(`Knowledge base: page "${slug}" not found in the registry.`);
  return p;
}
function section<T extends Section["type"]>(p: PageDef, type: T, heading: string): Extract<Section, { type: T }> {
  const s = p.sections.find((x) => x.type === type && ("heading" in x ? x.heading : x.title) === heading);
  if (!s) throw new Error(`Knowledge base: section "${heading}" (${type}) not found on /${p.slug}.`);
  return s as Extract<Section, { type: T }>;
}
const stepList = (xs: { title: string; body: string }[]) => xs.map((s, i) => `${i + 1}. **${s.title}.** ${s.body}`).join("\n") + "\n";
const steps = (p: PageDef, heading: string) => stepList(section(p, "steps", heading).steps);
const tableOf = (p: PageDef, heading: string) => { const t = section(p, "table", heading); return table(t.headers.map((h) => h || "Item"), t.rows); };
const faq = (q: string, a: string, source?: string, also?: string[]) =>
  `#### Q: ${q}\n\n${a}\n\n${also?.length ? `Also asked as: ${also.join(" · ")}\n\n` : ""}${source ? `Source: ${source}\n\n` : ""}`;

const plan = (id: string) => { const p = PLANS.find((x) => x.id === id); if (!p) throw new Error(`plan ${id}`); return p; };
const free = plan("free"), starter = plan("starter"), pro = plan("professional"), business = plan("business"), enterprise = plan("enterprise");
const priceOf = (p: (typeof PLANS)[number]) => (p.price === null ? "Custom (contact sales)" : `${inr(p.price)} / month`);
const extrasAll = [...new Set(PLANS.flatMap((p) => p.extras))];
const firstPlanWith = (extra: string) => PLANS.find((p) => p.extras.includes(extra))!;

/* ---------- pages used ---------- */
const P = {
  home: page("about-ecard"), how: page("how-it-works"), glance: page("product/ecard-at-a-glance"), contact: page("contact"),
  support: page("resources/help-center/contact-support"), account: page("resources/help-center/account-and-sign-in"),
  telegram: page("product/telegram-bot/connect-your-workspace"), team: page("product/team-and-security"),
  api: page("integrations/api"), trust: page("corporate-sites/trust-site"), billing: page("pricing/billing-and-payments"),
  pricingFaq: page("pricing/pricing-faq"), trial: page("pricing/14-day-free-trial"), awards: page("about-ecard/awards-and-recognition"),
  ama: page("ama"), pricing: page("pricing"), fair: page("pricing/fair-price-guarantee"),
  legal: page("legal-centre"), privacy: page("legal-centre/privacy-policy"), terms: page("legal-centre/terms-of-service"),
  dpa: page("legal-centre/data-processing"), cookies: page("legal-centre/cookie-policy"), compareplans: page("pricing/compare-plans"),
};
const ROLE_PAGES = ["owner-role", "admin-role", "manager-role", "member-role", "scan-only-guests"].map((s) => page(`product/team-and-security/${s}`));
/** Main page of each product area, in menu order. */
const MODULES = [
  "features/ai-card-scanning", "features/contact-management", "features/digital-business-card", "features/outreach",
  "features/telegram-bot", "features/meeting-memory", "features/events-expos", "features/link-tracking", "features/team-security", "mobile",
].map(page);

/* ---------- document ---------- */
let md = "";
const h2 = (n: number, t: string) => { md += `\n## ${n}. ${t}\n\n`; };
const h3 = (t: string) => { md += `### ${t}\n\n`; };
const p = (t: string) => { md += `${t}\n\n`; };

md += `# eCard: Ask Me Anything (AMA) Knowledge Base\n\n`;
md += `> Source of truth for the eCard Ask Me Anything assistant. Every answer the assistant gives must come from this document. If something is not written here, the assistant says so and points to Contact or Support instead of guessing (see section 10).\n`;

/* 1 */
h2(1, "Document Metadata");
md += table(["Field", "Value"], [
  ["Product", `${SITE.name}: ${SITE.tagline}`],
  ["Website", ORIGIN],
  ["Document", "Ask Me Anything (AMA) Knowledge Base"],
  ["Version", AMA_KB.version],
  ["Last Updated", today],
  ["Facts verified against ecard.gg on", SITE.verifiedOn],
  ["Purpose", "Grounded answers for the AMA assistant, and a downloadable reference of what the eCard website states about the product, plans, integrations, security, support and policies."],
  ["Built from", "The website's own content: plans and pricing, the page registry (pages marked verified), integrations directory, Fair Price data, recognition data, demo booking settings, contact form rules and offers."],
  ["How to update", "Change the website content, then run `npm run ama-kb`. Do not edit this file by hand: it is regenerated."],
  ["Download", `${ORIGIN}${AMA_KB.downloadPath} (also ${ORIGIN}${AMA_KB.staticPath})`],
]);
p(`\nPrices are in Indian rupees (INR) per month unless stated otherwise. Where the website says something is not published, this document says the same.`);

/* 2 */
h2(2, "Product / Platform Overview");
h3("What eCard Does");
p(`${SITE.tagline} ${P.home.intro}`);
p(section(P.home, "prose", "Why eCard Exists").paragraphs.join(" "));
h3("Who eCard Is For");
{ const s = section(P.home, "bullets", "Who It Is For"); p(s.intro ?? ""); md += bullets(s.items) + "\n"; }
h3("Key Benefits");
md += bullets(section(P.home, "cards", "What We Focus On").cards.map((c) => `**${c.title}:** ${c.body}`)) + "\n";
{ const s = section(P.home, "split", "Principles Behind The Product"); p(s.body.join(" ")); md += bullets(s.points) + "\n"; }
h3("eCard At A Glance");
md += tableOf(P.glance, "Key Facts") + "\n";
h3("What eCard Is And Is Not");
md += tableOf(P.glance, "What eCard Is: And Isn't") + "\n";
p(`**Where it runs:** ${section(P.glance, "prose", "Where It Runs").paragraphs.join(" ")}`);

/* 3 */
h2(3, "Core Features & Workflows");
h3("Included In Every Plan (Base Feature Set)");
md += bullets(BASE_FEATURES) + "\n";
h3("Product Modules");
for (const m of MODULES) md += `- **${m.title}** (${url(m)}): ${m.description}\n`;
md += "\n";
h3("Workflow: How eCard Works (Scan, Review, Follow Up)");
md += steps(P.how, "The Four Steps") + "\n";
p(section(P.how, "prose", "What Happens Behind The Scenes").paragraphs.join(" "));
{ const s = section(P.how, "split", "After The Meeting"); p(s.body.join(" ")); md += bullets(s.points) + "\n"; }
h3("Workflow: Create An Account And Sign In");
md += steps(P.account, "Creating An Account") + "\n";
p(section(P.account, "prose", "Signing In").paragraphs.join(" "));
p(`Forgotten password: reset it at ${SITE.forgotPassword}. Lost 2FA device: sign in with a saved recovery code.`);
h3("Workflow: Connect The Telegram Bot");
md += steps(P.telegram, "Step By Step") + "\n";
h3("Follow-Up: Email And WhatsApp");
p(`Intro emails are drafted by AI, previewed, and sent 5 seconds later from your own mailbox (SMTP). You can edit or cancel during that window. Supported email providers: ${list(EMAIL_PROVIDERS)}. WhatsApp messages open in one tap and can be written in ${list(WA_LANGUAGES)}.`);
h3("User Roles & Permissions");
p(`eCard has ${ROLES.length} roles: ${list(ROLES)}.`);
for (const r of ROLE_PAGES) md += `- **${r.title}:** ${r.intro}\n`;
md += "\n";
p(section(P.team, "callout", "What The Site Does Not Publish").body);

/* 4 */
h2(4, "Plans, Pricing & Limits");
h3("Plans And Prices");
md += table(["Plan", "Price", "For", "Users", "Storage", "Scans / month", "Extras"], PLANS.map((x) => [
  x.name + (x.popular ? " (Popular)" : ""), priceOf(x), x.audience, x.users, x.storage, x.scans, x.extras.length ? x.extras.join(", ") : "Base feature set only",
]));
p(`\nEvery plan includes the base feature set: ${list(BASE_FEATURES)}.`);
h3("Which Plan First Includes Each Extra");
md += table(["Extra", "First plan", "Price"], extrasAll.map((e) => { const f = firstPlanWith(e); return [e, f.name, priceOf(f)]; })) + "\n";
h3("Free Plan And Free Trial");
p(`- **Free plan:** ${inr(0)} a month with ${free.users} users, ${free.storage} storage and ${free.scans} scans a month. No end date is mentioned on the site.\n- **Trial:** ${PRICING_NOTES.trial} The trial gives Professional: ${pro.users} users, ${pro.storage}, ${pro.scans} scans a month, ${list(pro.extras)}.\n- ${section(P.trial, "callout", "After The Trial").body}`);
h3("Billing Terms");
md += bullets([PRICING_NOTES.currency, PRICING_NOTES.yearly, PRICING_NOTES.payment, PRICING_NOTES.cancel,
  `Enterprise pricing is custom: email ${SITE.salesEmail}.`,
  "On the pricing page the visitor's country is detected to show a currency. Only INR prices are approved; in other currencies paid plans show \"Custom Quote\". The detected country never changes what is charged."]) + "\n";
h3("Payment Methods");
md += tableOf(P.billing, "Payment Methods") + "\n";
h3("What The Website Does Not Publish About Pricing");
md += bullets([...section(P.pricingFaq, "bullets", "Not Published").items, "Refund terms", "Proration rules for plan changes", "What happens when a monthly scan limit is reached"]) + "\n";
p(section(P.billing, "callout", "What Is Not Published").body);
h3("Costs Outside Your eCard Plan");
md += bullets(section(P.pricingFaq, "bullets", "Costs That Sit Outside Your eCard Plan").items) + "\n";
h3("Fair Price Guarantee (Country-Based Pricing)");
p(`Page: ${link(P.fair)}. Countries are placed in pricing tiers by GDP per capita (${GDP_SOURCE.name}, indicator ${GDP_SOURCE.indicator}). The page lists ${COUNTRIES.length} countries.`);
md += table(["Tier", "GDP per capita (US$)", "Rate"], TIERS.map((t) => [
  t.label, t.minGdp == null ? "No data / special case" : t.maxGdp == null ? `${t.minGdp.toLocaleString("en-US")} and above` : `${t.minGdp.toLocaleString("en-US")} to under ${t.maxGdp.toLocaleString("en-US")}`, rateText(t),
])) + "\n";
p(DISCOUNTS_APPROVED
  ? "Discount rates above are approved."
  : "**Status:** discount percentages are not confirmed yet. The page shows \"Rate To Be Confirmed\" for discounted tiers. The assistant must never quote a percentage. To check a country's tier, use the Contact page.");
h3("Offers And Seasonal Deals");
{
  const live = OFFERS.filter((c) => c.published);
  md += live.length
    ? bullets(live.map((c) => `**${c.title}** (${c.startDate} to ${c.endDate}): ${c.summary}${c.discount ? ` Discount: ${c.discount}.` : " No discount is stated."} Page: ${url(`/pricing/deals_and_offers/${c.slug}`)}`)) + "\n"
    : "No offers are published.\n\n";
  p("Only the offers above are published. Offers show on the site only between their dates. No discount code or percentage is published unless it is written above.");
}

/* 5 */
h2(5, "Integrations & Technical Requirements");
h3("Integrations Directory");
p(`Full directory: ${url("/integrations")}. Types: ${list([...new Set(DIRECTORY.map((d) => d.kind))])}.`);
for (const c of CATEGORY_DEFS) {
  const items = DIRECTORY.filter((d) => d.category === c.id);
  if (!items.length) continue;
  md += `**${c.name}.** ${c.blurb}\n\n` + table(["Integration", "Type", "Plans", "What it does"], items.map((d) => [`[${d.name}](${url(d.href)})`, d.kind, d.audience, d.summary])) + "\n";
}
h3("AI Models (Bring Your Own Key)");
p(`Models named on the homepage: ${list(AI_MODELS)}. The homepage FAQ lists: ${list(AI_PROVIDERS_FAQ)}. You can add several keys: eCard rotates and fails over when one is rate-limited. API keys and SMTP passwords are encrypted with AES-256-GCM. Usage on your own key is billed by that provider.`);
h3("API And Webhooks");
md += tableOf(P.api, "Known Vs Not Yet Documented") + "\n";
md += tableOf(P.api, "Choosing Between Export, Webhooks And An API") + "\n";
p(section(P.api, "split", "Planning An Integration Today").body.join(" "));
h3("Technical Requirements");
md += bullets([
  "A phone or computer with a web browser. eCard runs in the browser; there is no native app to install.",
  "Optional: Telegram, to scan cards by sending photos to the eCard bot (linked with a one-time code from Settings → Telegram).",
  `An AI provider for card reading (${list(AI_PROVIDERS_FAQ)}); you can bring your own key.`,
  `A mailbox to send intro emails from your own address: ${list(EMAIL_PROVIDERS)}.`,
  "A Google account for Google Contacts sync and Calendar & Meet booking (Starter and above).",
  "A receiver URL for webhooks (Professional and above).",
  "Access to your DNS settings for a custom domain (Business and Enterprise).",
  "The people you meet do not need the app: they get an email or WhatsApp message and can open your digital card in any browser.",
]) + "\n";

/* 6 */
h2(6, "Security, Privacy & Data Handling");
h3("Security Controls The Website Publishes");
md += tableOf(P.trust, "Trust Center Summary") + "\n";
md += bullets(section(P.team, "cards", "What eCard Provides For Teams").cards.map((c) => `**${c.title}:** ${c.body}`)) + "\n";
h3("How Card Data Is Handled");
md += bullets([
  "Nothing is saved until you review the scanned fields.",
  "When you scan, the photo goes to the AI provider you selected, using your key if you brought one. The address field is checked against Google Maps.",
  "Bulk export is on every plan; the compliance checklist covers consent, export and deletion.",
  "Archive, blacklist and duplicate merge keep the contact book clean.",
  "Never send passwords, 2FA or recovery codes, API keys or SMTP passwords to anyone, including eCard support.",
]) + "\n";
h3("Not Published");
p(section(P.trust, "prose", "What A Trust Site Normally Adds").paragraphs.join(" "));
md += bullets(["Certifications or audit reports (for example SOC 2 or ISO 27001): none published.", "Hosting location and subprocessor list: not published.",
  "Security contact or responsible-disclosure policy: not published. Write to contact@ecard.gg asking for a security contact, without exploit details.",
  "Uptime figures, SLAs and a detailed permission matrix: not published."]) + "\n";
h3("Legal Documents");
p(`${P.legal.intro} Index: ${url(P.legal)}.`);
md += bullets([P.privacy, P.terms, P.dpa, P.cookies].map((d) => `${link(d)}: ${d.intro}`)) + "\n";

/* 7 */
h2(7, "Support, Contact & Demo Booking");
h3("Company Details");
md += table(["Item", "Detail"], [
  ["Company / product", SITE.name],
  ["Website", ORIGIN],
  ["Email (sales, Enterprise, general)", SITE.salesEmail],
  ["Sign up", SITE.signUp],
  ["Sign in", SITE.signIn],
  ["Forgot password", SITE.forgotPassword],
  ["Contact page", url(P.contact)],
  ["Book a demo", url(DEMO.path)],
  ["Phone support", "Not published"],
  ["Support hours and response times", "Not published"],
  ["Social profiles", `${list(SOCIAL.map((s) => s.name))} icons appear in the footer, followed by an "Email us" button that opens ${SITE.salesEmail}; profile links are not published.`],
]) + "\n";
h3("Which Channel To Use");
md += tableOf(P.contact, "Which Question Goes Where") + "\n";
md += bullets(section(P.support, "cards", "Who To Contact").cards.map((c) => `**${c.title}:** ${c.body}`)) + "\n";
h3("Contact Form");
p(`Page: ${url(P.contact)}. Fields: name, email, country code and phone number, company (optional), topic, company size and message (${CONTACT_LIMITS.message[0]} to ${CONTACT_LIMITS.message[1].toLocaleString("en-US")} characters). After a successful send the form shows: "Thank you! Your message was delivered. We'll get back to you soon."`);
md += table(["Topic options", "Company size options"], Array.from({ length: Math.max(CONTACT_TOPICS.length, COMPANY_COUNTS.length) }, (_, i) => [CONTACT_TOPICS[i] ?? "", COMPANY_COUNTS[i] ?? ""])) + "\n";
p(`Choosing "Other" asks for the topic in your own words. Messages cannot contain links or HTML.`);
h3("Book A Demo");
{
  const day = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  md += stepList([
    { title: "Open the booking page", body: `Go to ${url(DEMO.path)}.` },
    { title: "Pick a day", body: `Days: ${list(DEMO.days.map((d) => day[d]))}, from tomorrow up to ${DEMO.maxDaysAhead} days ahead.` },
    { title: "Pick a time", body: `Slots (${DEMO.zoneName} time, ${DEMO.zoneAbbr}): ${DEMO.slots.join(", ")}. Each slot also shows the time in your own time zone.` },
    { title: "Add your details", body: "Name, email, phone with country code, company and what you want to see." },
    { title: "Confirm", body: "The page shows the booking in India time and your time. eCard confirms by email." },
  ]) + "\n";
  p(`If the booking form does not load, email ${SITE.salesEmail}.`);
}
h3("Ask Me Anything (AMA)");
p(`${P.ama.intro} Page: ${url(P.ama)}. The chat assistant answers instantly from this document. If it can't answer, ask the team on the Ask Me Anything page.`);
md += stepList(AMA_STEPS.map((s) => ({ title: s.title, body: s.body }))) + "\n";
p(`Question length: ${AMA_LIMITS.question[0]} to ${AMA_LIMITS.question[1]} characters. Topics: ${list(AMA_TOPICS.map((t) => t.label))}.`);

/* 8 */
h2(8, "Awards & Recognition");
p(`Page: ${link(P.awards)}.`);
if (verifiedAwards.length) md += table(["Award", "Issuer", "Year", "Proof"], verifiedAwards.map((a) => [a.title, a.platform, String(a.year ?? ""), a.proofUrl ?? ""])) + "\n";
else p("**Verified awards: none yet.** eCard has not received an award that can be checked on an issuing platform, so the assistant must not claim any award, rating, ranking or badge.");
p(`Review platforms where customers may review eCard in future (not awards, no rating): ${list(platforms.map((x) => x.platform))}.`);
p(`Recognition eCard is working towards (none awarded): ${list(recognitionThemes.map((t) => t.title))}.`);

/* 9 */
h2(9, "Comprehensive FAQs & Edge Cases");
h3("9.1 Quick Answers");
const QUICK: { q: string; a: string; also: string[]; src: PageDef | string }[] = [
  { q: "What is eCard?", a: `${SITE.tagline} ${P.home.intro}`, also: ["what does ecard do", "tell me about ecard", "explain the platform", "product overview"], src: P.home },
  { q: "Who is eCard for?", a: `${section(P.home, "bullets", "Who It Is For").items.join("; ")}.`, also: ["is it for real estate", "use cases", "is ecard for sales teams", "target users"], src: P.home },
  { q: "How much does eCard cost?", a: `${PLANS.map((x) => `${x.name}: ${priceOf(x)}`).join("; ")}. Prices are in INR per month; GST is applied where applicable.`, also: ["price", "pricing", "how much is it", "plans and prices", "monthly cost", "subscription fee"], src: P.pricing },
  { q: "Is eCard free?", a: `Yes. The Free plan costs ${inr(0)} a month and includes ${free.users} users, ${free.storage} storage and ${free.scans} scans a month, with every base feature.`, also: ["free plan", "free tier", "is there a free version", "do I have to pay"], src: page("pricing/free-plan") },
  { q: "Is there a free trial?", a: `${PRICING_NOTES.trial} It includes ${pro.users} users, ${pro.storage}, ${pro.scans} scans a month, ${list(pro.extras)}.`, also: ["trial", "can I try it", "test before buying", "14 day trial", "pro trial"], src: P.trial },
  { q: "Do I need a credit card to start?", a: "No. The Free plan and the 14-day Professional trial need no card.", also: ["card required", "credit card for trial", "sign up without card"], src: P.trial },
  { q: "What happens when the trial ends?", a: `${section(P.trial, "callout", "After The Trial").body} Since no card is needed for the trial, you are not charged automatically without choosing a plan.`, also: ["day 15", "after trial", "trial expiry", "trial over"], src: P.trial },
  { q: "How do I pay?", a: `${PRICING_NOTES.payment} ${PRICING_NOTES.currency}`, also: ["payment methods", "can I pay by UPI", "EMI", "net banking", "pay with card", "international payment"], src: P.billing },
  { q: "Is GST included in the price?", a: "GST is applied where applicable. Check the total at checkout.", also: ["tax", "GST invoice", "prices with tax"], src: P.billing },
  { q: "Is there yearly billing?", a: `${PRICING_NOTES.yearly} Yearly prices are not published.`, also: ["annual plan", "yearly price", "annual discount", "billed yearly"], src: P.billing },
  { q: "Can I cancel any time?", a: `${PRICING_NOTES.cancel} Bulk export is on every plan, so download what you need before then.`, also: ["cancel subscription", "how do I cancel", "lock-in", "stop paying"], src: P.billing },
  { q: "Do you offer refunds?", a: "Refund terms are not published on the website. Please ask the eCard team through the Contact page or contact@ecard.gg.", also: ["refund policy", "money back", "can I get my money back"], src: P.billing },
  { q: "What happens if I use all my scans?", a: "The website does not describe the exact behaviour, and it does not say unused scans carry over. Upgrading raises the monthly scan limit.", also: ["scan limit reached", "out of scans", "over the limit", "overage charges"], src: page("pricing/free-plan") },
  { q: "Which plan should I choose?", a: section(P.compareplans, "steps", "Choosing A Plan In Four Questions").steps.map((s) => `${s.title} ${s.body}`).join(" "), also: ["best plan", "which plan is right for me", "recommend a plan", "compare plans"], src: P.compareplans },
  { q: "Is there an Enterprise plan?", a: `Yes. Enterprise has the same listed features as Business (unlimited users, storage and scans, ${list(enterprise.extras)}) with custom pricing. Email ${SITE.salesEmail}.`, also: ["enterprise pricing", "large team", "custom contract", "volume pricing"], src: page("pricing/enterprise-plan") },
  { q: "Which plan includes white label and a custom domain?", a: `White label and custom domain start on ${firstPlanWith("White label & custom domain").name} (${priceOf(business)}) and are also on Enterprise.`, also: ["white-label", "own branding", "custom domain", "my logo on cards"], src: page("product/team-and-security/white-label") },
  { q: "Which AI reads my cards?", a: VERIFIED_FAQS[0].a, also: ["which AI model", "OCR engine", "can I use my own OpenAI key", "bring your own key", "Claude or GPT"], src: P.home },
  { q: "Do I need to install an app?", a: "No. eCard works in any phone browser with no app to install. You can also scan cards through the Telegram bot. eCard is not a native mobile app.", also: ["mobile app", "android app", "iOS app", "download the app", "is there an app"], src: P.home },
  { q: "Do the people I meet need the app?", a: VERIFIED_FAQS[1].a, also: ["does the recipient need ecard", "do contacts need an account"], src: P.home },
  { q: "Can I send emails from my own address?", a: VERIFIED_FAQS[2].a, also: ["SMTP", "send from Gmail", "own mailbox", "email provider"], src: P.home },
  { q: "How does the Telegram bot know my workspace?", a: VERIFIED_FAQS[3].a, also: ["connect Telegram", "link Telegram bot", "telegram code", "scan with telegram"], src: P.telegram },
  { q: "Which languages are supported for WhatsApp?", a: `${list(WA_LANGUAGES)}.`, also: ["WhatsApp Hindi", "WhatsApp Marathi", "message languages"], src: P.how },
  { q: "Can I edit an intro email before it sends?", a: "Yes. You preview the AI draft, and you can edit or cancel it before it sends after 5 seconds from your own SMTP.", also: ["5 second send", "cancel email", "email preview"], src: P.how },
  { q: "Does scanning save contacts automatically?", a: "No. Nothing is saved until you review the fields.", also: ["auto save", "review before save"], src: P.how },
  { q: "Is there an API or webhooks?", a: `Webhooks send signed events for each new contact and start on ${firstPlanWith("Webhooks").name} (${priceOf(pro)}). An API is mentioned on the site, but no public API reference is published (endpoints, authentication and rate limits are not documented). For API access, email ${SITE.salesEmail}.`, also: ["API documentation", "which plan has webhooks", "webhook payload", "developer API", "integrate with my CRM", "Zapier"], src: P.api },
  { q: "Does eCard sync with Google Contacts?", a: `Yes, from ${firstPlanWith("Google Contacts sync").name} (${priceOf(starter)}) and above. Google Calendar & Meet booking also starts on Starter.`, also: ["Google sync", "Gmail contacts", "Google Calendar", "Google Meet booking"], src: page("product/contact-management/google-contacts-sync") },
  { q: "Can I import and export contacts?", a: "Yes. Bulk import and export (CSV) is in the base set on every plan.", also: ["CSV import", "export to Excel", "backup contacts", "move my data out"], src: page("product/contact-management/bulk-import-and-export") },
  { q: "Which roles does eCard support?", a: `${list(ROLES)}. A detailed permission matrix is not published.`, also: ["user roles", "permissions", "team access", "scan only guest", "admin rights"], src: P.team },
  { q: "Is my data safe?", a: VERIFIED_FAQS[5].a + " API keys and SMTP passwords are encrypted with AES-256-GCM.", also: ["security", "is ecard secure", "encryption", "2FA", "data protection"], src: P.team },
  { q: "Is eCard SOC 2 or ISO 27001 certified?", a: "No certifications, attestations or audit reports are published.", also: ["certifications", "compliance certificates", "GDPR certified", "security audit"], src: P.trust },
  { q: "Where is my data hosted?", a: "The website does not publish the hosting location or a subprocessor list. Ask contact@ecard.gg and keep the written reply.", also: ["data location", "data residency", "which country is data stored", "subprocessors"], src: P.trust },
  { q: "How do I report a security issue?", a: "No security contact or disclosure policy is published. Write to contact@ecard.gg asking for a security contact, and do not send exploit details until a dedicated channel is confirmed.", also: ["vulnerability", "bug bounty", "responsible disclosure"], src: P.trust },
  { q: "How do I contact eCard?", a: `Email ${SITE.salesEmail} (sales, Enterprise and general questions) or use the Contact page at ${url(P.contact)}. Product questions can also go through any help option inside the app when signed in.`, also: ["support email", "customer support", "talk to someone", "contact details", "help"], src: P.contact },
  { q: "Is there a phone support line?", a: "The website does not list a support phone number, support hours or response times.", also: ["phone number", "call support", "helpline", "support hours"], src: P.support },
  { q: "How do I book a demo?", a: `Go to ${url(DEMO.path)}, pick a day (Monday to Saturday, from tomorrow up to ${DEMO.maxDaysAhead} days ahead) and a time (${DEMO.zoneName} time, ${DEMO.zoneAbbr}), add your details and confirm. eCard confirms by email.`, also: ["schedule a demo", "product walkthrough", "see a demo", "demo call"], src: url(DEMO.path) },
  { q: "How do I sign up?", a: `Go to ${SITE.signUp}. Enter your name, an optional workspace name, your email and a password, and pick a plan.`, also: ["create account", "register", "get started", "open an account"], src: P.account },
  { q: "How do I sign in or reset my password?", a: `Sign in at ${SITE.signIn} with your email and password (plus an authenticator code if 2FA is on). Forgot your password? Use ${SITE.forgotPassword}. Lost your 2FA device? Sign in with a saved recovery code.`, also: ["login", "log in", "forgot password", "can't sign in", "locked out", "2FA lost"], src: P.account },
  { q: "What is the Fair Price Guarantee?", a: `Country-based pricing: countries are placed in tiers by GDP per capita (World Bank). ${DISCOUNTS_APPROVED ? "" : "Discount percentages are not confirmed yet (\"Rate To Be Confirmed\"), so no percentage can be quoted. "}Use the Contact page to confirm your country's tier.`, also: ["country discount", "regional pricing", "discount for India", "PPP pricing", "fair pricing"], src: P.fair },
  { q: "Are there any offers or discounts right now?", a: (() => { const live = OFFERS.filter((c) => c.published); return live.length ? `${live.map((c) => `${c.title} (${c.startDate} to ${c.endDate}): ${c.summary}`).join(" ")} No discount code or percentage is published.` : "No offers are published right now."; })(), also: ["deals", "coupon", "promo code", "Christmas offer", "sale"], src: url("/pricing/deals_and_offers") },
  { q: "Has eCard won any awards?", a: verifiedAwards.length ? `Yes: ${verifiedAwards.map((a) => `${a.title} (${a.platform}${a.year ? `, ${a.year}` : ""})`).join("; ")}.` : "No verified awards are published yet. G2, Capterra and other review platforms are listed only as places customers may review eCard in future; they are not awards.", also: ["awards", "recognition", "ratings", "reviews", "G2 rating"], src: P.awards },
];
for (const x of QUICK) md += faq(x.q, x.a, typeof x.src === "string" ? x.src : link(x.src), x.also);

h3("9.2 Homepage FAQs");
for (const f of VERIFIED_FAQS) md += faq(f.q, f.a, `[Home](${ORIGIN}/)`);

h3("9.3 Edge Cases And Boundaries");
md += bullets([
  "**Questions about another company's product or prices:** not covered. Use the fallback reply.",
  "**Requests for a discount, custom price or exception:** only published prices can be quoted. Enterprise and country tiers are confirmed by the eCard team.",
  "**Account-specific questions (my invoice, my usage, why my scan failed):** the assistant cannot see accounts. Point to the help pages, the in-app help option, or the Contact page.",
  "**Anything the website marks as not published** (refunds, proration, overage, yearly prices, hosting, subprocessors, certifications, SLAs, API reference, support hours, phone number): say it is not published and point to contact@ecard.gg.",
  "**Legal advice:** the legal pages are drafts pending review. Quote what they say, and suggest asking eCard or a lawyer for anything binding.",
  "**Secrets:** never ask for or accept passwords, 2FA or recovery codes, API keys or SMTP passwords.",
  "**Awards, ratings and customer numbers:** never state any that are not in section 8.",
]) + "\n";

h3("9.4 FAQs From Every Verified Page");
p("Grouped by page. Each answer is the text published on that page.");
const seen = new Set<string>();
for (const pg of ALL_PAGES.filter((x) => x.source === "verified" && x.faqs?.length)) {
  md += `**${pg.title}** (${url(pg)})\n\n`;
  for (const f of pg.faqs as FAQ[]) {
    const key = `${pg.slug}|${f.q}`;
    if (seen.has(key)) continue;
    seen.add(key);
    md += faq(f.q, f.a, link(pg));
  }
}

/* 10 */
h2(10, "Strict Fallback / Boundary Rules");
p("The AMA assistant follows these rules for every question:");
md += [
  "1. **Answer only from this document.** Do not use outside knowledge, guesses or assumptions about eCard.",
  "2. **Quote exact figures.** Prices, limits, plan names, days, times and email addresses must match this document word for word.",
  "3. **Say when something is not published.** If the document says an item is not published, say so plainly and point to contact@ecard.gg.",
  "4. **When the document does not cover the question, use the standard fallback reply below.** Do not invent an answer, and do not say a feature exists or does not exist.",
  "5. **Never invent** prices, discounts, offers, awards, ratings, customers, certifications, integrations, dates or policies.",
  "6. **Show the source.** Each answer names the section or page it came from.",
  "7. **Offer a human.** After any answer, point the visitor to the Ask Me Anything page, the Contact page or Book a Demo for anything more.",
  "8. **Protect secrets and personal data.** Never request passwords, codes, API keys or other people's contact details.",
].join("\n") + "\n\n";
p("**Standard fallback reply:**");
p(`> ${AMA_KB_FALLBACK}`);
p(`Useful links for the fallback: Contact ${url(P.contact)} · Email ${SITE.salesEmail} · Book a demo ${url(DEMO.path)} · Help Center ${url(page("resources/help-center"))}.`);

/* 11 */
h2(11, "Synonyms & Keywords Map");
p("Words and phrases visitors use, and the section that answers them. The AMA search uses this table to match both casual and technical questions.");
md += table(["Terms and variations", "Go to section"], AMA_KB_SYNONYMS.map((s) => [s.terms.join(", "), s.section]));

h3("Links For Each Section");
p("Link buttons the AMA assistant shows under an answer, chosen by the section the question is about (from the table above). An answer also links to the page it was taken from. \"Fallback\" is used when the document does not cover a question.");
{
  const L = (label: string, pg: PageDef | string) => `[${label}](${url(pg)})`;
  const demo = L("Book a Demo", DEMO.path), contact = L("Contact", P.contact), help = L("Help Center", page("resources/help-center"));
  const LINK_MAP: [string, string[]][] = [
    ["Product / Platform Overview", [L("Platform Overview", page("product/platform-overview")), L("How It Works", P.how), demo]],
    ["Core Features & Workflows", [L("All Features", page("product/platform-overview/all-features")), L("How It Works", P.how), help]],
    ["Plans, Pricing & Limits", [L("Pricing", P.pricing), L("Compare Plans", P.compareplans), demo]],
    ["Integrations & Technical Requirements", [L("Integrations", page("integrations")), L("API", P.api), contact]],
    ["Security, Privacy & Data Handling", [L("Trust Centre", page("trust-centre")), L("Legal Centre", P.legal), contact]],
    ["Support, Contact & Demo Booking", [contact, demo, help]],
    ["Awards & Recognition", [L("Awards & Recognition", P.awards), L("About eCard", P.home)]],
    ["Fallback", [contact, demo, L("Ask Me Anything", P.ama)]],
  ];
  md += table(["Section", "Links"], LINK_MAP.map(([s, ls]) => [s, ls.join(" · ")]));
}

/* Appendix */
md += `\n## Appendix: Verified Pages\n\nEvery page marked verified on the website, with its summary.\n\n`;
md += table(["Page", "URL", "Summary"], ALL_PAGES.filter((x) => x.source === "verified").map((x) => [x.title, url(x), x.description]));

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, md.replace(/\n{3,}/g, "\n\n"), "utf8");
console.log(`Wrote ${OUT}: ${(md.length / 1024).toFixed(0)} KB, ${QUICK.length} quick answers, ${seen.size} page FAQs.`);
