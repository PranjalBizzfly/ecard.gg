import { ArrowDown, BookOpenCheck, ClipboardCheck, MessageCircleQuestion, MessagesSquare, PenLine, type LucideIcon } from "lucide-react";
import type { PageDef } from "@/content/types";
import { pathFor, trail } from "@/content/registry";
import { AMA_STEPS, PUBLISHED_ANSWERS, topicLabel } from "@/content/ama";
import { Breadcrumbs } from "@/components/blocks";
import { JsonLd } from "@/components/JsonLd";
import { AmaForm } from "./AmaForm";

const STEP_ICONS: LucideIcon[] = [PenLine, ClipboardCheck, MessagesSquare, BookOpenCheck];
const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

/** /ama: Ask Me Anything. Question form plus the answers the team has published. */
export function AmaPage({ page }: { page: PageDef }) {
  const crumbs = trail(page.slug);
  const contactHref = pathFor("contact");

  return (
    <div className="ip ama">
      <JsonLd page={page} crumbs={crumbs} />

      <section className="ip-hero ama-hero">
        <div className="container-x ama-hero-inner">
          <Breadcrumbs items={crumbs} />
          <span className="ip-eyebrow">Ask Me Anything (AMA)</span>
          <h1 className="ip-h1">{page.h1}</h1>
          <p className="ip-intro">{page.intro}</p>
          <div className="ip-actions">
            <a href="#ask-form" className="btn-primary">Ask A Question <ArrowDown className="size-4" aria-hidden /></a>
            <a href="#published-answers" className="btn-ghost">Read Answers</a>
          </div>
        </div>
      </section>

      <section id="ask-form" className="container-x ama-sec ama-ask" aria-labelledby="ama-ask-h">
        <div className="ama-ask-copy">
          <span className="ama-tag"><MessageCircleQuestion className="size-4" aria-hidden />Your Question</span>
          <h2 id="ama-ask-h" className="ama-h2">Ask in Under a Minute</h2>
          <p className="ama-lead">
            Sign in with your eCard account, write your question, choose a topic and send it. Switch on anonymous mode if you would rather not show your name on this page.
          </p>
          <ol className="ama-steps">
            {AMA_STEPS.map((s, i) => {
              const I = STEP_ICONS[i];
              return (
                <li key={s.n} className="ama-step">
                  <span className="ama-step-ico" aria-hidden><I /></span>
                  <div>
                    <p className="ama-step-h"><span className="ama-step-n">{s.n}</span> {s.title}</p>
                    <p className="ama-step-b">{s.body}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
        <div className="ama-ask-form">
          <AmaForm contactHref={contactHref} />
        </div>
      </section>

      <section id="published-answers" className="container-x ama-sec ama-answers" aria-labelledby="ama-ans-h">
        <div className="ama-ans-head">
          <span className="ama-tag"><BookOpenCheck className="size-4" aria-hidden />Published Answers</span>
          <h2 id="ama-ans-h" className="ama-h2">Questions The Team Has Answered</h2>
        </div>
        {PUBLISHED_ANSWERS.length === 0 ? (
          <div className="ama-empty">
            <MessagesSquare className="ama-empty-ico" aria-hidden />
            <p className="ama-empty-h">No answers published yet</p>
            <p>Questions are reviewed by the team first. Answers will appear here once they are written and approved.</p>
            <a href="#ask-form" className="btn-primary">Be The First To Ask</a>
          </div>
        ) : (
          <ul className="ama-list">
            {PUBLISHED_ANSWERS.map((a) => (
              <li key={a.question} className="ama-qa">
                <p className="ama-qa-meta">{topicLabel(a.topic)} · Asked by {a.askedBy} · {fmtDate(a.date)}</p>
                <h3 className="ama-qa-q">{a.question}</h3>
                <p className="ama-qa-a">{a.answer}</p>
                <p className="ama-qa-by">Answered by {a.answeredBy}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
