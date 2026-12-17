import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  // Hide the floating "N" dev indicator; compile and runtime errors are still shown.
  devIndicators: false,
  // ~420 static pages: use fewer, lighter build workers so builds fit on low-memory machines.
  experimental: {
    staticGenerationMinPagesPerWorker: 150,
    staticGenerationMaxConcurrency: 4,
    staticGenerationRetryCount: 1,
  },
  partialPrefetching: true,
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
      // Directory-style names → the existing Integrations Directory
      { source: "/apps", destination: "/integrations", permanent: true },
      { source: "/apps-directory", destination: "/integrations", permanent: true },
    ];
  },
};

export default nextConfig;
