/**
 * Awards & Recognition data (page: /about-ecard/awards-and-recognition).
 *
 * verifiedAwards stays EMPTY until eCard receives an award that can be checked on the issuing platform.
 * To add one, give: exact title, issuer (platform), year and a public proof link. Never add an award,
 * rating or badge that has not been issued.
 *
 * platforms lists public review platforms where customers MAY review eCard in future. They are not awards,
 * carry no rating and are not linked.
 */

export interface Recognition {
  id: string;
  status: "verified" | "potential";
  /** Issuer or review platform. */
  platform: string;
  /** Text monogram shown on the medallion (no trademarked logos). */
  mark: string;
  title: string;
  category: string;
  description: string;
  /** Verified awards only. */
  year?: number;
  /** Verified awards only: public page where the award can be checked. */
  proofUrl?: string;
}

/** eCard's type of business, used in the recognition copy. */
export const RECOGNITION_CATEGORY = "AI visiting-card CRM";

export const verifiedAwards: Recognition[] = [];

const potential = (id: string, platform: string, mark: string, title: string, description: string): Recognition => ({
  id, status: "potential", platform, mark, title, category: "AI Visiting-Card CRM", description,
});

export const platforms: Recognition[] = [
  potential("g2", "G2", "G2", "Software Reviews", "A peer review marketplace where verified users rate B2B software."),
  potential("capterra", "Capterra", "Ca", "Software Reviews", "A software directory with user reviews to help businesses compare tools."),
  potential("getapp", "GetApp", "GA", "Software Reviews", "A business app discovery site with user reviews and comparisons."),
  potential("software-advice", "Software Advice", "SA", "Software Reviews", "A software review and advisory platform for business buyers."),
  potential("clutch", "Clutch", "Cl", "B2B Service Reviews", "A B2B ratings and reviews platform based on verified client interviews."),
  potential("goodfirms", "GoodFirms", "GF", "B2B Service Reviews", "A research and review platform for service providers and software."),
  potential("designrush", "DesignRush", "DR", "Agency Directory", "A B2B marketplace that lists and ranks agencies by service."),
];

/** Kinds of recognition eCard is working towards. None of these have been awarded. */
export const recognitionThemes: { title: string; description: string; platforms: string[] }[] = [
  { title: "Industry Awards", description: `Independent industry programmes that recognise ${RECOGNITION_CATEGORY} software.`, platforms: ["G2", "Clutch"] },
  { title: "Best Service Provider", description: "Recognition earned through verified client feedback on delivery and support.", platforms: ["Clutch", "GoodFirms"] },
  { title: "Best AI Visiting-Card CRM Company", description: `Category listings for ${RECOGNITION_CATEGORY} providers.`, platforms: ["DesignRush", "Clutch"] },
  { title: "B2B Service Excellence", description: "Signals of consistent quality for business customers.", platforms: ["Clutch", "GoodFirms"] },
  { title: "Customer Choice Awards", description: "Recognition driven by what real users say in public reviews.", platforms: ["Capterra", "GetApp", "Software Advice"] },
  { title: "Industry Rankings", description: "Category rankings that compare providers on public review data.", platforms: ["G2", "DesignRush"] },
  { title: "Software & Platform Review Recognition", description: "Badges awarded by software review platforms to well reviewed products.", platforms: ["G2", "Capterra", "GetApp"] },
];
