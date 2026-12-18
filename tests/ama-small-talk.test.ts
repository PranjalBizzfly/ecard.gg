import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { answerQuestion, parseKnowledgeBase, safeHref } from "../src/lib/ama-kb-search";
import { matchSmallTalk, normalizeMessage, parseSmallTalk } from "../src/lib/ama-small-talk";
import { AMA_KB_FALLBACK, AMA_KB_SYNONYMS, AMA_SUGGESTIONS } from "../src/content/ama-kb";

const talk = parseSmallTalk(readFileSync("public/docs/ama-small-talk.md", "utf8"));
const kb = parseKnowledgeBase(readFileSync("public/docs/ama-knowledge-base.md", "utf8"));
const group = (q: string) => matchSmallTalk(talk, q)?.heading;
/** Same order as /api/ama/answer. */
const ask = (q: string) => matchSmallTalk(talk, q) ?? answerQuestion(kb, q);

test("messages are normalised: case, punctuation, emoji, apostrophes, spacing, stretched letters", () => {
  assert.equal(normalizeMessage("  HELLO!!!  "), "hello");
  assert.equal(normalizeMessage("What's   up?? 👋"), "whats up");
  assert.equal(normalizeMessage("hiiiii"), "hi");
  assert.equal(normalizeMessage("नमस्कार!"), "नमस्कार");
});

test("casual messages get the right small-talk group", () => {
  const cases: Record<string, string[]> = {
    Greetings: ["hi", "Hello!", "hey there", "GOOD MORNING.", "hellooooo", "hi 👋"],
    "Check-ins": ["how are you?", "Hi, how are you?", "what's up"],
    Thanks: ["thanks", "Thank you so much!", "ok thanks", "thx"],
    Farewells: ["bye", "ok bye", "thanks, bye!", "good night"],
    Apologies: ["sorry", "oops"],
    Acknowledgements: ["ok", "Okay.", "great"],
    Confirmations: ["yes", "no thanks", "got it"],
    "About The Assistant": ["who are you?", "are you a bot?"],
    Help: ["help", "ok, help", "Help me please!", "what can you do?", "मदत"],
    Humour: ["tell me a joke", "lol"],
    Tests: ["test", "testing 1 2 3"],
    "Talk To A Person": ["talk to a human", "Can I speak to someone?"],
    "Greetings (Hindi)": ["नमस्ते", "namaste ji"],
    "Greetings (Marathi)": ["नमस्कार", "हाय", "namaskar"],
    "Check-ins (Hindi)": ["आप कैसे हैं?", "kaise ho"],
    "Check-ins (Marathi)": ["कसे आहात?", "kasa ahes"],
    "Thanks (Hindi)": ["धन्यवाद", "shukriya"],
    "Thanks (Marathi)": ["खूप धन्यवाद"],
  };
  for (const [name, qs] of Object.entries(cases)) for (const q of qs) assert.equal(group(q), name, q);
});

test("a casual word inside a real question does not trigger small talk", () => {
  for (const q of ["help with pricing", "test export", "hi, how much does it cost?", "can you help me connect telegram", "who are you sharing my data with",
    "ok so what is the free plan", "good morning email template", "thanks but how do I cancel", "hello world api example", "human resources use case", "test my smtp settings", "yes I want a demo", "start free trial", "get started", "bot"]) {
    assert.equal(matchSmallTalk(talk, q), null, q);
  }
  assert.match(ask("help with pricing").answer, /₹/);
  assert.match(ask("hi, how much does it cost?").answer, /₹/);
});

test("no knowledge base question, suggestion or topic word is taken over by small talk", () => {
  const questions = [...kb.chunks.flatMap((c) => [c.heading, ...c.aliases]), ...AMA_SUGGESTIONS.map((s) => s.question), ...AMA_KB_SYNONYMS.flatMap((s) => s.terms)];
  const taken = questions.filter((q) => matchSmallTalk(talk, q));
  // Deliberate: "help" and requests for a person get a short reply with links.
  const intended = ["help", "human", "talk to someone", "customer care"];
  assert.deepEqual([...new Set(taken)].filter((q) => !intended.includes(q.toLowerCase())), []);
});

test("questions nobody documented still get the knowledge base fallback", () => {
  for (const q of ["who is the ceo", "what's the weather in delhi", "share price of tesla", "?"]) {
    const a = ask(q);
    assert.equal(a.matched, false, q);
    assert.equal(a.answer, AMA_KB_FALLBACK, q);
  }
});

test("small-talk links are safe and point to pages the knowledge base knows", () => {
  const md = readFileSync("public/docs/ama-knowledge-base.md", "utf8");
  for (const g of talk.groups) {
    assert.ok(g.links.length <= 3, g.name);
    for (const l of g.links) {
      assert.equal(safeHref(l.href), l.href, l.href);
      assert.ok(md.includes(`https://ecard.gg${l.href}`), `${g.name}: ${l.href}`);
    }
  }
  const bad = parseSmallTalk("## X\nTriggers: hi\nReply: Hello\nLinks: [a](javascript:alert(1)) · [b](//evil.com) · [c](/contact)");
  assert.deepEqual(matchSmallTalk(bad, "hi")?.links, [{ label: "c", href: "/contact" }]);
});

test("an empty or incomplete document turns small talk off without errors", () => {
  for (const md of ["", "# Title only", "## Greetings\nTriggers: hi", "Reply: no group"]) assert.equal(matchSmallTalk(parseSmallTalk(md), "hi"), null);
});

test("a missing file is handled by the loader", async () => {
  const cwd = process.cwd();
  const { mkdtempSync, rmdirSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const dir = mkdtempSync(`${tmpdir()}/ama-`);
  try {
    process.chdir(dir); // the loader resolves its path from the working directory when it is first imported
    const { smallTalk, SMALL_TALK_FILE } = await import("../src/lib/ama-kb");
    assert.equal(existsSync(SMALL_TALK_FILE), false);
    assert.equal(matchSmallTalk(await smallTalk(), "hi"), null);
  } finally { process.chdir(cwd); rmdirSync(dir); }
});
