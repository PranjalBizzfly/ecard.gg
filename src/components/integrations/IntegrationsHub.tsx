import type { PageDef } from "@/content/types";
import { SITE } from "@/content/site";
import { pathFor, trail } from "@/content/registry";
import {
  CATEGORIES, DIRECTORY, DIRECTORY_SEO, EMPTY_TIPS, POPULAR, TOP_SEARCHES,
} from "@/content/integrations-directory";
import { Breadcrumbs, FaqList } from "@/components/blocks";
import { IntegrationsDirectory, type IntegrationsDirectoryProps } from "./IntegrationsDirectory";
import "@/styles/integrations.css";

/** /integrations: the Integrations Directory, built from the site's own integration pages. */
export function IntegrationsHub({ page }: { page: PageDef }) {
  const crumbs = trail(page.slug);
  const url = `${SITE.url}/${page.slug}`;
  const abs = (h: string) => `${SITE.url}${h === "/" ? "" : h}`;

  const graph: object[] = [
    { "@type": "BreadcrumbList", itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.title, item: abs(c.href) })) },
    {
      "@type": "CollectionPage", "@id": url, url, name: DIRECTORY_SEO.title, description: DIRECTORY_SEO.description,
      isPartOf: { "@id": `${SITE.url}/#website` },
      mainEntity: {
        "@type": "ItemList", numberOfItems: DIRECTORY.length,
        itemListElement: DIRECTORY.map((d, i) => ({ "@type": "ListItem", position: i + 1, name: d.name, url: abs(d.href) })),
      },
    },
  ];
  if (page.faqs?.length) {
    graph.push({ "@type": "FAQPage", mainEntity: page.faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) });
  }
  const json = JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c");

  // Strip cells point only at routes that exist in the registry.
  const strip: IntegrationsDirectoryProps["strip"] = [
    { icon: "request", title: "Ask About An Integration", body: "Tell the eCard team which tool matters to how you work.", href: pathFor("contact"), cta: "Contact the team" },
    { icon: "api", title: "Plan With Webhooks & API", body: "See what is documented today and what to ask before you build.", href: pathFor("integrations/api"), cta: "Read about the API" },
    { icon: "features", title: "See What eCard Does", body: "The whole platform, from AI card scanning to follow-ups and tracking.", href: pathFor("platform"), cta: "See the platform" },
    { icon: "guides", title: "Learn More", body: "Step-by-step guides for setting up eCard and its integrations.", href: pathFor("resources/guides"), cta: "Read the guides" },
  ];

  return (
    <div data-no-typing="">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />
      <section className="ip ip-hero ixd-hero">
        <div className="container-x ixd-hero-inner">
          <Breadcrumbs items={crumbs} />
          <span className="ip-eyebrow">Integrations Directory</span>
          <h1 className="ip-h1">eCard Integrations</h1>
          <p className="ip-intro">
            {DIRECTORY.length} tools eCard works with: AI models that read your cards, mailboxes that send your intros, Telegram, WhatsApp,
            Google tools, data import and export, and the ways to pay. Each one links to a page on what it does and which plan includes it.
          </p>
        </div>
      </section>
      <div className="container-x ixd-wrap">
        <IntegrationsDirectory
          items={DIRECTORY}
          categories={CATEGORIES}
          popular={POPULAR.map((p) => ({ name: p.name, href: p.href }))}
          topSearches={TOP_SEARCHES}
          emptyTips={EMPTY_TIPS}
          strip={strip}
        />
      </div>
      {page.faqs?.length ? (
        <div className="ip container-x ixd-faq">
          <FaqList faqs={page.faqs} heading="Integration Questions" />
        </div>
      ) : null}
    </div>
  );
}
