import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Instrument_Sans, Inter, Manrope } from "next/font/google";
import { Header } from "@/components/Header";
import { Footer, LANDING_PATHS } from "@/components/Footer";
import { FooterSlot } from "@/components/FooterSlot";
import { Motion } from "@/components/Motion";
import { Intro, introInitScript } from "@/components/Intro";
import { SITE } from "@/content/site";
import { themeInitScript } from "@/lib/theme";
import { ScrollButtons } from "@/components/ScrollButtons";
import { AmaWidget } from "@/components/ama/AmaWidget";
import { DemoPopup } from "@/components/demo/DemoPopup";
import { OffersWidget } from "@/components/offers/OffersWidget";
import { SalesforgeTracking } from "@/components/SalesforgeTracking";
import { ALL_PAGES } from "@/content/registry";
import { CATEGORIES, MASTER_DASHBOARD } from "@/content/site";
import type { SearchEntry } from "@/components/SearchPalette";

/** Compact index of every page for the header search (title, href, section). */
const SEARCH_INDEX: SearchEntry[] = ALL_PAGES.map((p) => ({ t: p.title, h: p.slug ? `/${p.slug}` : "/", c: CATEGORIES[p.category].label }));
import "./globals.css";
import "@/styles/features.css";
import "@/styles/header-footer.css";
import "@/styles/reference-ui.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
// Reference design: Inter (body) + Manrope (h1–h3).
const inter = Inter({ variable: "--font-inter", subsets: ["latin"], display: "swap" });
const manrope = Manrope({ variable: "--font-manrope", subsets: ["latin"], weight: ["400", "500", "600", "700", "800"], display: "swap" });
// Brand typeface for the eCard wordmark (logo guide, Nov 2026)
const instrumentSans = Instrument_Sans({ variable: "--font-instrument-sans", subsets: ["latin"], weight: ["600", "700"] });

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: "eCard | AI Visiting Card CRM", template: "%s | eCard" },
  description: "eCard reads visiting cards with AI, files them as clean contacts, remembers where you met, and sends the follow-up by email, WhatsApp or your digital card.",
  applicationName: "eCard",
  icons: { icon: "/brand/ecard-icon.svg" },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f4fa" },
    { media: "(prefers-color-scheme: dark)", color: "#0c0b14" },
  ],
  width: "device-width",
  initialScale: 1,
};

const orgLd = JSON.stringify({
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "Organization", "@id": `${SITE.url}/#org`, name: "eCard", url: SITE.url, logo: `${SITE.url}/brand/ecard-icon.svg` },
    { "@type": "WebSite", "@id": `${SITE.url}/#website`, url: SITE.url, name: "eCard", publisher: { "@id": `${SITE.url}/#org` } },
  ],
});

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // data-scroll-behavior: new pages open at the top at once; only in-page jumps scroll smoothly.
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning className={`${geistSans.variable} ${geistMono.variable} ${instrumentSans.variable} ${inter.variable} ${manrope.variable} h-full antialiased`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <script dangerouslySetInnerHTML={{ __html: introInitScript }} />
        {/* Master Dashboard: starting light/dark mode, then the one connector tag (every page). */}
        <script dangerouslySetInnerHTML={{ __html: "window.__mdMode=document.documentElement.classList.contains('dark')?'dark':'light';" }} />
        {MASTER_DASHBOARD.key && <script src={`${MASTER_DASHBOARD.url}/md.js`} data-key={MASTER_DASHBOARD.key} defer />}
      </head>
      <body className="flex min-h-full flex-col">
        <Intro />
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-surface focus:px-4 focus:py-2 focus:shadow">Skip to content</a>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: orgLd }} />
        <Header searchIndex={SEARCH_INDEX} />
        <main id="main" className="flex-1">{children}</main>
        <FooterSlot hideOn={LANDING_PATHS}><Footer variant="default" /></FooterSlot>
        <ScrollButtons />
        <AmaWidget />
        <OffersWidget />
        <DemoPopup />
        <Motion />
        <SalesforgeTracking />
      </body>
    </html>
  );
}
