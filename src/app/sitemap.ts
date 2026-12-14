import type { MetadataRoute } from "next";
import { ALL_PAGES } from "@/content/registry";
import { SITE } from "@/content/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date(SITE.verifiedOn);
  return [{ url: `${SITE.url}/book-a-demo`, lastModified, changeFrequency: "monthly" as const, priority: 0.8 }, ...ALL_PAGES.map((p) => ({
    url: p.slug ? `${SITE.url}/${p.slug}` : SITE.url,
    lastModified,
    changeFrequency: p.category === "legal" ? ("yearly" as const) : ("monthly" as const),
    priority: p.slug === "" ? 1 : p.slug.split("/").length === 1 ? 0.8 : 0.6,
  }))];
}
