/**
 * Writes .md-site.json (Master Dashboard Site content) from the header and footer code.
 * Run again whenever the header or footer changes: npx tsx scripts/gen-md-site.tsx
 */
import { writeFileSync } from "node:fs";
import { NAV } from "../src/components/nav";
import { SITE, SOCIAL } from "../src/content/site";
import { FOOTER_UPPER, FOOTER_LOWER, FOOTER_WHY } from "../src/components/Footer";

const abs = (u: string) => u;
const content = {
  header: {
    topbar: { text: "New Telegram bot: snap a card, it's saved and emailed", link: { label: "", url: "/new-telegram-bot" } },
    nav: [
      { label: "Home", url: "/" },
      ...NAV.map((g) => ({ label: g.label, children: [...g.items, ...(g.footer ? [g.footer] : [])].map((i) => ({ label: i.label, url: i.href })) })),
      { label: "Pricing", url: "/pricing" },
    ],
    buttons: [{ label: "Sign In", url: SITE.signIn, plain: true }, { label: "Start Free", url: SITE.signUp, primary: true }],
    search_placeholder: "Search",
    show_socials: false,
    show_contact: false,
  },
  brand: {
    description: SITE.tagline,
    copyright: "© {year} eCard. All rights reserved. Prices in INR. GST applied where applicable.",
  },
  contact: { sales_email: SITE.salesEmail },
  // eCard has no official social accounts yet: logos shown, no real link.
  socials: Object.fromEntries(SOCIAL.map((s) => [s.name.toLowerCase(), ""])),
  social_order: SOCIAL.map((s) => s.name.toLowerCase()),
  social_placement: "brand",
  groups: [...FOOTER_UPPER, ...FOOTER_LOWER].map((g) => ({ title: g.title, links: g.items.map(([slug, title]) => ({ label: title, url: abs(`/${slug}`) })) })),
  cards: [
    { title: "AI Card Scanning", subtitle: "Your model, reviewed before saving", badge: "Scan", url: "/ai-card-scanning" },
    { title: "Trust Centre", subtitle: "2FA, audit log, encrypted keys", badge: "Secure", url: "/trust-centre" },
    { title: "Help Centre", subtitle: "Guides and answers", badge: "Support", url: "/support/help-centre" },
    { title: "Pricing", subtitle: "Free plan · 14-day trial", badge: "Plans", url: "/pricing" },
  ],
  payment_groups: [{ title: "We Accept", items: ["UPI", "Visa", "Mastercard", "Net banking", "Wallets", "EMI"].map((label) => ({ label })) }],
  badges: FOOTER_WHY,
  cta: { button: { label: "Talk To Sales", url: "/contact-sales" } },
};

const site = {
  content,
  layout: {
    header: { colors: { background: "#f6f4fa", text: "#16132a", link: "#16132a", topbar: "#0f0b1f", topbar_text: "#ffffff" } },
    footer: {
      colors: { background: "#0f0b1f", text: "#9ba3b4", heading: "#ffffff", link: "#c9cfdb" },
      place: { cards: "brand", socials: "brand", badges: "col:Why eCard", cta: "col:Why eCard", legal: "bottom", copyright: "center" },
      brand_order: ["desc", "socials", "cards"],
    },
  },
  pages: [
    { slug: "privacy", title: "Privacy Policy", mode: "link", url: "/legal-centre/privacy-policy" },
    { slug: "terms", title: "Terms Of Service", mode: "link", url: "/legal-centre/terms-of-service" },
    { slug: "cookie", title: "Cookie Policy", mode: "link", url: "/legal-centre/cookie-policy" },
    { slug: "acceptable-use", title: "Acceptable Use", mode: "link", url: "/legal-centre/acceptable-use" },
    { slug: "data-processing", title: "Data Processing", mode: "link", url: "/legal-centre/data-processing" },
    { slug: "disclaimer", title: "Disclaimer", mode: "link", url: "/legal-centre/disclaimer" },
  ],
};
writeFileSync(".md-site.json", JSON.stringify(site, null, 2) + "\n");
console.log(`groups ${content.groups.length}, nav ${content.header.nav.length}`);
