import { notFound } from "next/navigation";
import { getPage } from "@/content/registry";
import { pageMetadata } from "@/lib/seo";
import { AmaPage } from "@/components/ama/AmaPage";
import "@/styles/ama.css";

export function generateMetadata() {
  const page = getPage("ama");
  return page ? pageMetadata(page) : {};
}

export default function Page() {
  const page = getPage("ama");
  if (!page) notFound();
  return <AmaPage page={page} />;
}
