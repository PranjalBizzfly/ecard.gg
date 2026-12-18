/**
 * Server-side loader for the Ask Me Anything knowledge base (public/docs/ama-knowledge-base.md).
 * Used only by route handlers: it reads the file from disk, so it never runs in the browser and no key or
 * secret is involved. The parsed index is kept in memory and rebuilt when the file changes.
 */
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { parseKnowledgeBase, type KnowledgeBase } from "./ama-kb-search";
import { parseSmallTalk, type SmallTalk } from "./ama-small-talk";

/** Also listed in next.config.ts (outputFileTracingIncludes), so the file ships with the server build. */
export const KB_FILE = path.join(process.cwd(), "public", "docs", "ama-knowledge-base.md");

let cache: { mtime: number; text: string; kb: KnowledgeBase } | null = null;

async function load() {
  const { mtimeMs } = await stat(KB_FILE);
  if (cache && cache.mtime === mtimeMs) return cache;
  const text = await readFile(KB_FILE, "utf8");
  cache = { mtime: mtimeMs, text, kb: parseKnowledgeBase(text) };
  return cache;
}

/** The document as written (for downloads). */
export async function knowledgeBaseText(): Promise<string> {
  return (await load()).text;
}

/** Replies for greetings and other casual messages. Also listed in next.config.ts. */
export const SMALL_TALK_FILE = path.join(process.cwd(), "public", "docs", "ama-small-talk.md");

const NO_SMALL_TALK = parseSmallTalk("");
let talkCache: { mtime: number; talk: SmallTalk } | null = null;
let talkWarned = false;

/** The parsed small-talk replies. A missing or unreadable file only turns small talk off; questions still work. */
export async function smallTalk(): Promise<SmallTalk> {
  try {
    const { mtimeMs } = await stat(SMALL_TALK_FILE);
    if (talkCache?.mtime !== mtimeMs) talkCache = { mtime: mtimeMs, talk: parseSmallTalk(await readFile(SMALL_TALK_FILE, "utf8")) };
    return talkCache.talk;
  } catch (err) {
    if (!talkWarned) console.warn("[ama] small talk unavailable:", err instanceof Error ? err.message : err);
    talkWarned = true;
    return NO_SMALL_TALK;
  }
}

/** The parsed, searchable knowledge base. */
export async function knowledgeBase(): Promise<KnowledgeBase> {
  return (await load()).kb;
}
