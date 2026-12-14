import { sendLeadToSalesforge, type LeadContext, type SendOptions } from "./salesforge/send";

const str = (v: unknown, n: number) => (typeof v === "string" ? v.slice(0, n) : undefined);

/** Reads the browser's page/UTM data; everything is optional and cut to size. */
export function readContext(raw: unknown): LeadContext {
  if (!raw || typeof raw !== "object") return {};
  const t = raw as { page?: Record<string, unknown>; utm?: Record<string, unknown> };
  const utm: Record<string, string | undefined> = {};
  for (const k of ["source", "medium", "campaign", "term", "content"]) utm[k] = str(t.utm?.[k], 200);
  return { page: { url: str(t.page?.url, 2000), title: str(t.page?.title, 200) }, utm };
}

/** Sends while the visitor waits (one quick retry), so success is only shown after real delivery. */
export async function deliver(formId: string, lead: Record<string, unknown>, context: LeadContext, options: SendOptions) {
  const result = await sendLeadToSalesforge(formId, lead, context, { retries: 1, timeoutMs: 8000, delaysMs: [1000], ...options });
  return result.delivered;
}

export const NOT_DELIVERED = "We couldn't deliver your message just now.";
