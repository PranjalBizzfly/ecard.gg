"use client";

import { useEffect, type ReactNode } from "react";
import { useMdLegalPage } from "@/lib/md";
import { LEGAL_SLUGS } from "@/lib/md-legal";

/**
 * A legal page's body: Master Dashboard's text when set there, else the site's own page.
 * mode "link" redirects to that URL; "text" shows the server-sanitized HTML as given.
 */
export function MdLegal({ route, children }: { route: string; children: ReactNode }) {
  const page = useMdLegalPage(LEGAL_SLUGS[route]);
  useEffect(() => {
    if (page?.mode === "link" && page.url) window.location.replace(page.url);
  }, [page]);
  if (page?.mode === "text" && page.html) {
    return (
      <div className="ip-legal-md">
        {page.updated && <p className="text-sm text-ink-500">Last updated {page.updated}</p>}
        <div className="prose-md" dangerouslySetInnerHTML={{ __html: page.html }} />
      </div>
    );
  }
  return <>{children}</>;
}
