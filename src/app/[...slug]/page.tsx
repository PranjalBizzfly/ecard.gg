import { notFound } from "next/navigation";
import { ALL_PAGES, getPage } from "@/content/registry";
import { PageView } from "@/components/PageView";
import { DirectoryPage } from "@/components/DirectoryPage";
import { RecognitionPage } from "@/components/recognition/RecognitionPage";
import { IntegrationsHub } from "@/components/integrations/IntegrationsHub";
import { DIRECTORY_SEO } from "@/content/integrations-directory";
import { pageMetadata } from "@/lib/seo";

export function generateStaticParams() {
  return ALL_PAGES.filter((p) => !p.custom && p.slug).map((p) => ({ slug: p.slug.split("/") }));
}

export async function generateMetadata({ params }: PageProps<"/[...slug]">) {
  const { slug } = await params;
  const page = getPage(slug.join("/"));
  if (!page) return {};
  // The Integrations Directory builds its title and description from the real count.
  if (page.id === "integrations") return pageMetadata({ ...page, seoTitle: DIRECTORY_SEO.title, description: DIRECTORY_SEO.description });
  return pageMetadata(page);
}

export default async function Page({ params }: PageProps<"/[...slug]">) {
  const { slug } = await params;
  const page = getPage(slug.join("/"));
  if (!page || page.custom) notFound();
  if (page.id === "site-index") return <DirectoryPage page={page} />;
  if (page.id === "about/awards") return <RecognitionPage page={page} />;
  if (page.id === "integrations") return <IntegrationsHub page={page} />;
  return <PageView page={page} />;
}
