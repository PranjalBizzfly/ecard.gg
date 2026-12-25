import { notFound } from "next/navigation";
import { getPage, pathFor, trail } from "@/content/registry";
import { pageMetadata } from "@/lib/seo";
import { VERIFIED_FAQS } from "@/content/site";
import { HeroMock } from "@/components/HeroMock";
import { FaqList } from "@/components/blocks";
import { JsonLd } from "@/components/JsonLd";
import { Landing, type LandingMocks } from "@/components/landing/Landing";
import { landingLoaderScript } from "@/components/landing/intro-keys";
import { DIRECTORY } from "@/content/integrations-directory";
import { platforms } from "@/content/recognition";
import "@/styles/kit/landing.css";

export function generateMetadata() {
  const p = getPage("ecard");
  return p ? pageMetadata(p) : {};
}

/** Legacy route key of the page whose sample illustration each mock reuses (sample data only). */
const MOCK_SOURCE: Record<keyof LandingMocks, string> = {
  scan: "features/ai-card-scanning", crm: "features/contact-management", card: "features/digital-business-card",
  outreach: "features/whatsapp-follow-ups", analytics: "features/link-tracking",
};

/** /ecard: "Discover eCard", the product landing page. */
export default function EcardPage() {
  const page = getPage("ecard");
  if (!page) notFound();
  const mocks = Object.fromEntries(
    Object.entries(MOCK_SOURCE).map(([k, old]) => {
      const p = getPage(pathFor(old).slice(1)) ?? getPage(pathFor(MOCK_SOURCE.scan).slice(1))!;
      return [k, <HeroMock key={k} page={p} />];
    }),
  ) as LandingMocks;
  return (
    <>
      <JsonLd page={page} crumbs={trail("ecard")} />
      {/* Decides before paint whether the once-a-session preloader shows. */}
      <script dangerouslySetInnerHTML={{ __html: landingLoaderScript }} />
      <Landing
        mocks={mocks}
        faq={<FaqList faqs={VERIFIED_FAQS} heading="Questions About eCard" />}
        integrations={DIRECTORY.map((d) => ({ name: d.name, href: d.href, kind: d.kind }))}
        platforms={platforms.map((p) => ({ name: p.platform, short: p.mark, type: p.category }))}
      />
    </>
  );
}
