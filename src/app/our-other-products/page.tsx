import type { Metadata } from "next";

export const metadata: Metadata = { title: "Our Other Products", description: "Other software we build." };

/** Our Other Products: the site's page header and one Master Dashboard placeholder. */
export default function OurOtherProductsPage() {
  return (
    <div className="ip container-x ip-body">
      <h1 className="ip-h1">Our Other Products</h1>
      <p className="ip-intro">Other software we build.</p>
      <div data-md="products" />
    </div>
  );
}
