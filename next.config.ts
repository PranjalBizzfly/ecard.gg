import type { NextConfig } from "next";
import { wallTime } from "./src/lib/tz";
import { DEMO } from "./src/content/demo";

const nextConfig: NextConfig = {
  cacheComponents: true,
  // Date used in prerendered HTML (footer year and deals) until the browser reads the real one.
  env: { BUILD_DAY: wallTime(new Date(), DEMO.timeZone).date },
  // Hide the floating "N" dev indicator; compile and runtime errors are still shown.
  devIndicators: false,
  // ~420 static pages: use fewer, lighter build workers so builds fit on low-memory machines.
  experimental: {
    staticGenerationMinPagesPerWorker: 150,
    staticGenerationMaxConcurrency: 4,
    staticGenerationRetryCount: 1,
  },
  partialPrefetching: true,
  // The Ask Me Anything routes read the knowledge base and small-talk replies from disk; ship them with their server build.
  outputFileTracingIncludes: {
    "/api/ama/*": ["./public/docs/ama-knowledge-base.md", "./public/docs/ama-small-talk.md"],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async redirects() {
    return [
      // www → apex canonical domain (architecture item 2)
      { source: "/:path*", has: [{ type: "host", value: "www.ecard.gg" }], destination: "https://ecard.gg/:path*", permanent: true },
      // Architecture legal URLs → existing policy pages (avoid duplicate content)
      { source: "/legal/terms", destination: "/legal-centre/terms-of-service", permanent: true },
      { source: "/legal/privacy", destination: "/legal-centre/privacy-policy", permanent: true },
      { source: "/legal/cookies", destination: "/legal-centre/cookie-policy", permanent: true },
      { source: "/legal/dpa", destination: "/legal-centre/data-processing", permanent: true },
      // Kit-style addresses for the Awards page → the site's existing Awards & Recognition page
      { source: "/recognition", destination: "/about-ecard/awards-and-recognition", permanent: true },
      { source: "/company/recognition", destination: "/about-ecard/awards-and-recognition", permanent: true },
      { source: "/fair-price-guarantee", destination: "/pricing/fair-price-guarantee", permanent: true },
      // Old deal URLs of offers that are still live or upcoming → their pages under Pricing. Retired deal pages are gone (404).
      { source: "/deals", destination: "/pricing/deals_and_offers", permanent: true },
      ...([["christmas", "christmas_offer"], ["boxing-day", "boxing_day_offer"], ["year-end-clearance", "year_end_offer"], ["new-year", "new_year_offer"], ["valentines-day", "valentines_day_offer"], ["easter", "easter_offer"]] as const)
        .map(([from, to]) => ({ source: `/deals/${from}`, destination: `/pricing/deals_and_offers/${to}`, permanent: true })),
      // Directory-style names → the existing Integrations Directory
      { source: "/apps", destination: "/integrations", permanent: true },
      { source: "/apps-directory", destination: "/integrations", permanent: true },
    ];
  },
};

export default nextConfig;
