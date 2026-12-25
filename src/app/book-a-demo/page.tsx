import type { Metadata } from "next";
import { DemoForm } from "@/components/demo/DemoForm";

const title = "Book A Demo";
const description = "Book an eCard demo: pick a day and time in your own time zone or India time, and tell us what you want to see.";

export const metadata: Metadata = { title, description, alternates: { canonical: "/book-a-demo" }, openGraph: { title, description, url: "/book-a-demo" } };

export default function BookDemoPage() {
  return (
    <div className="ip container-x demo-page">
      <h1 className="ip-h1">{title}</h1>
      <DemoForm />
    </div>
  );
}
