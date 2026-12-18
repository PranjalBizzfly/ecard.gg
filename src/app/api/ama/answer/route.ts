import { answerQuestion } from "@/lib/ama-kb-search";
import { knowledgeBase, smallTalk } from "@/lib/ama-kb";
import { matchSmallTalk } from "@/lib/ama-small-talk";

/**
 * POST /api/ama/answer  { question }  →  { ok, matched, answer, links, heading, section, source, related }
 *
 * Greetings, thanks and other casual messages get a reply from public/docs/ama-small-talk.md first.
 * Everything else: answers Ask Me Anything questions from the knowledge base document (public/docs/ama-knowledge-base.md),
 * on the server. Answers are passages taken from the document; when nothing matches well enough the reply is
 * the document's own fallback text (section 10), with matched: false. No AI provider or API key is used.
 */
const MAX_BODY = 4_000;
const MAX_QUESTION = 500;

export async function POST(request: Request) {
  const raw = await request.text().catch(() => "");
  if (!raw || raw.length > MAX_BODY) return Response.json({ ok: false, error: "Invalid request." }, { status: 400 });

  let question = "";
  try {
    const body: unknown = JSON.parse(raw);
    if (body && typeof body === "object" && typeof (body as { question?: unknown }).question === "string") question = (body as { question: string }).question.trim();
  } catch {
    return Response.json({ ok: false, error: "Invalid request." }, { status: 400 });
  }
  if (!question || question.length > MAX_QUESTION) {
    return Response.json({ ok: false, error: `Please write a question of up to ${MAX_QUESTION} characters.` }, { status: 422 });
  }

  try {
    const result = matchSmallTalk(await smallTalk(), question) ?? answerQuestion(await knowledgeBase(), question);
    return Response.json({ ok: true, ...result }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error("[ama] knowledge base unavailable:", err instanceof Error ? err.message : err);
    return Response.json({ ok: false, error: "The knowledge base is not available just now." }, { status: 503 });
  }
}
