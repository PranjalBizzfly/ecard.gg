import { notFound } from "next/navigation";
import { getPage, pathFor, trail } from "@/content/registry";
import { pageMetadata } from "@/lib/seo";
import { VERIFIED_FAQS } from "@/content/site";
import { HeroMock } from "@/components/HeroMock";
import { PricingTable } from "@/components/interactive/PricingTable";
import { FaqList } from "@/components/blocks";
import { JsonLd } from "@/components/JsonLd";
import { FooterBottom } from "@/components/FooterBottom";
import { EcardLanding, type MockKey } from "@/components/ecard-landing/EcardLanding";
import "@/styles/kit/tokens.css";
import "@/styles/kit/landing.css";
import "@/styles/kit/hero-scanner.css";

export function generateMetadata() {
  const p = getPage("ecard");
  return p ? pageMetadata(p) : {};
}

/** Legacy route key of the page whose sample illustration each mock reuses. */
const MOCK_SOURCE: Record<MockKey, string> = {
  scan: "features/ai-card-scanning", crm: "features/contact-management", card: "features/digital-business-card",
  email: "features/automated-email-outreach", whatsapp: "features/whatsapp-follow-ups", telegram: "features/telegram-bot",
  meeting: "features/meeting-memory", event: "features/events-expos", analytics: "features/link-tracking", admin: "features/team-security",
};

export default function EcardPage() {
  const page = getPage("ecard");
  if (!page) notFound();
  const mocks = Object.fromEntries(
    Object.entries(MOCK_SOURCE).map(([k, old]) => {
      const p = getPage(pathFor(old).slice(1)) ?? getPage(pathFor(MOCK_SOURCE.scan).slice(1))!;
      return [k, <HeroMock key={k} page={p} />];
    }),
  ) as Record<MockKey, React.ReactNode>;
  const pricingFaqs = getPage("pricing")?.faqs ?? [];
  return (
    <>
      <JsonLd page={page} crumbs={trail("ecard")} />
      <EcardLanding
        mocks={mocks}
        pricing={<PricingTable />}
        footerBottom={<FooterBottom />}
        faq={<FaqList faqs={[...VERIFIED_FAQS, ...pricingFaqs]} heading="Questions About eCard" />}
        links={{ awards: pathFor("about/awards"), fairPrice: pathFor("pricing/fair-price-guarantee"), about: pathFor("about"), guides: pathFor("resources/guides"), help: pathFor("help"), integrations: pathFor("integrations") }}
      />
    </>
  );
}
