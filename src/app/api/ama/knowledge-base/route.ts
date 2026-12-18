import { AMA_KB } from "@/content/ama-kb";
import { knowledgeBaseText } from "@/lib/ama-kb";

/**
 * GET /api/ama/knowledge-base: downloads the Ask Me Anything knowledge base as a Markdown file.
 * Add ?view=1 to open it in the browser instead of downloading it.
 */
export async function GET(request: Request) {
  try {
    const text = await knowledgeBaseText();
    const view = new URL(request.url).searchParams.has("view");
    return new Response(text, {
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        "Content-Disposition": `${view ? "inline" : "attachment"}; filename="${AMA_KB.file}"`,
        "Cache-Control": "public, max-age=300",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    console.error("[ama] knowledge base file missing:", err instanceof Error ? err.message : err);
    return new Response("The knowledge base is not available just now.", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  }
}
