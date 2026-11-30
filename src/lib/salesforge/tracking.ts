/**
 * Browser-side page and UTM tracking for Salesforge leads. The first landing URL's
 * utm_* values are kept in sessionStorage so they survive moving between pages.
 */
const KEY = "salesforge_utm";
const UTM = ["source", "medium", "campaign", "term", "content"] as const;

export function captureUtm() {
  try {
    if (sessionStorage.getItem(KEY)) return;
    const q = new URLSearchParams(location.search);
    const utm = Object.fromEntries(UTM.map((k) => [k, q.get(`utm_${k}`) ?? ""]).filter(([, v]) => v));
    sessionStorage.setItem(KEY, JSON.stringify(utm));
  } catch { /* storage blocked: send without UTM */ }
}

export function salesforgeTracking(): { page: { url: string; title: string }; utm: Record<string, string> } {
  let utm: Record<string, string> = {};
  try { utm = JSON.parse(sessionStorage.getItem(KEY) ?? "{}"); } catch { /* ignore */ }
  return { page: { url: location.href, title: document.title }, utm };
}
