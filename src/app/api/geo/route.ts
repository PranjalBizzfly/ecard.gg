/** The visitor's country as reported by the CDN/edge, if any. */
export async function GET(request: Request) {
  const h = request.headers;
  const country = h.get("cf-ipcountry") ?? h.get("x-vercel-ip-country") ?? h.get("cloudfront-viewer-country");
  return Response.json({ country: country?.toUpperCase() ?? null }, { headers: { "cache-control": "private, no-store" } });
}
