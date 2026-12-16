"use client";

import { useState } from "react";
import { DEFAULT_COUNTRY, countryByIso } from "@/content/countries";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { COMPANY_COUNTS, FIELD_ORDER, LIMITS, OTHER_TOPIC, TOPICS, validateAll, validateField, type ContactErrors, type ContactField, type ContactValues } from "@/lib/contact-validation";
import { CountrySelect } from "./CountrySelect";
import { Listbox } from "./Listbox";
import { salesforgeTracking } from "@/lib/salesforge/tracking";
import { SITE } from "@/content/site";

const EMPTY: ContactValues = { name: "", email: "", country: DEFAULT_COUNTRY, phone: "", company: "", topic: "", otherTopic: "", companyCount: "", message: "" };
const IDS: Record<ContactField, string> = { name: "cf-name", email: "cf-email", country: "cf-country", phone: "cf-phone", company: "cf-company", topic: "cf-topic", otherTopic: "cf-other", companyCount: "cf-size", message: "cf-msg" };

/**
 * Lead form. Errors show while typing once the input is wrong, and for empty fields only
 * after blur or submit. The server route checks everything again. Success is shown only
 * when it confirms delivery; otherwise the visitor can retry or send the text by email.
 */
export function ContactForm({ subject = "eCard enquiry", formId }: { subject?: string; formId?: string }) {
  const [values, setValues] = useState<ContactValues>(EMPTY);
  const [touched, setTouched] = useState<Partial<Record<ContactField, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);
  const [serverErrors, setServerErrors] = useState<ContactErrors>({});
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "failed" | "undelivered" | "emailed">("idle");

  const errorOf = (f: ContactField) => {
    const v = values[f].trim();
    const err = validateField(f, values[f], values);
    if (err && (v !== "" || touched[f] || submitted)) return err;
    return undefined;
  };

  const set = (f: ContactField, v: string) => {
    setValues((s) => ({ ...s, [f]: v }));
    setServerErrors((s) => ({ ...s, [f]: undefined }));
  };
  const blur = (f: ContactField) => setTouched((t) => ({ ...t, [f]: true }));

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitted(true);
    const errs = validateAll(values);
    const first = FIELD_ORDER.find((f) => errs[f]);
    if (first) { document.getElementById(IDS[first])?.focus(); return; }

    // Forms with no CRM destination are sent by the visitor, from their own email app.
    if (!formId) { window.location.assign(mailtoHref()); setStatus("emailed"); return; }

    setStatus("sending");
    try {
      const res = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...values, formId, tracking: salesforgeTracking() }) });
      const data = (await res.json()) as { ok: boolean; errors?: ContactErrors & { form?: string }; phone?: string };
      if (!data.ok && data.errors?.form) { setStatus("undelivered"); return; }
      if (!data.ok) {
        setServerErrors(data.errors ?? {});
        setStatus("failed");
        const bad = FIELD_ORDER.find((f) => data.errors?.[f]);
        if (bad) document.getElementById(IDS[bad])?.focus();
        return;
      }
      setStatus("sent");
      setValues(EMPTY);
      setTouched({});
      setSubmitted(false);
    } catch {
      setStatus("undelivered");
    }
  };

  const country = countryByIso(values.country);
  const mailtoHref = () => `mailto:${SITE.salesEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(`Name: ${values.name}\nPhone: ${country?.dial ?? ""} ${values.phone}\nCompany: ${values.company}\nTopic: ${values.topic === OTHER_TOPIC ? `Other: ${values.otherTopic}` : values.topic}\nCompany size: ${values.companyCount}\n\n${values.message}`)}`;
  const req = <span className="req" aria-hidden> *</span>;
  const field = (f: ContactField) => {
    const err = errorOf(f) ?? serverErrors[f];
    return { err, aria: { "aria-invalid": !!err, "aria-describedby": err ? `${IDS[f]}-e` : undefined } };
  };
  const errText = (f: ContactField, err?: string) => (err ? <p id={`${IDS[f]}-e`} className="cf-error">{err}</p> : null);

  const name = field("name"), email = field("email"), phone = field("phone"), company = field("company"), topic = field("topic"), other = field("otherTopic"), size = field("companyCount"), message = field("message");
  const count = values.message.length;
  const cc = field("country");
  const input = "ip-control";

  return (
    <MotionConfig reducedMotion="user">
    <form noValidate onSubmit={onSubmit} className="ip-form">
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor={IDS.name} className="ip-label">Name{req}</label>
          <input id={IDS.name} name="name" required autoComplete="name" maxLength={LIMITS.name[1] + 10} className={input} value={values.name}
            onChange={(e) => set("name", e.target.value)} onBlur={() => blur("name")} {...name.aria} />
          {errText("name", name.err)}
        </div>
        <div>
          <label htmlFor={IDS.email} className="ip-label">Work email{req}</label>
          <input id={IDS.email} name="email" required type="email" inputMode="email" autoComplete="email" className={input} value={values.email}
            onChange={(e) => set("email", e.target.value)} onBlur={() => blur("email")} {...email.aria} />
          {errText("email", email.err)}
        </div>
      </div>
      <div>
        <label htmlFor={IDS.phone} className="ip-label">Phone{req}</label>
        <div className="cc-row">
          <CountrySelect id={IDS.country} value={values.country} onChange={(iso) => set("country", iso)} describedBy={cc.aria["aria-describedby"]} />
          <input id={IDS.phone} name="phone" required type="tel" inputMode="numeric" autoComplete="tel-national" className={`${input} min-w-0 flex-1`}
            maxLength={country?.max ?? 15} placeholder={country ? `${country.min === country.max ? country.min : `${country.min} to ${country.max}`} digits` : undefined}
            value={values.phone}
            onKeyDown={(e) => { if (e.key.length === 1 && !/\d/.test(e.key) && !e.ctrlKey && !e.metaKey) e.preventDefault(); }}
            onChange={(e) => set("phone", e.target.value.replace(/\D/g, ""))} onBlur={() => blur("phone")} {...phone.aria} />
        </div>
        {errText("country", cc.err)}
        {errText("phone", phone.err)}
      </div>
      <div>
        <label htmlFor={IDS.company} className="ip-label">Company <span className="text-ink-500">(optional)</span></label>
        <input id={IDS.company} name="company" autoComplete="organization" className={input} value={values.company}
          onChange={(e) => set("company", e.target.value)} onBlur={() => blur("company")} {...company.aria} />
        {errText("company", company.err)}
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor={IDS.topic} className="ip-label">Topic{req}</label>
          <Listbox id={IDS.topic} label="Topic" options={TOPICS} value={values.topic} placeholder="Select a topic" invalid={!!topic.err}
            describedBy={topic.aria["aria-describedby"]} onChange={(v) => set("topic", v)} onBlur={() => blur("topic")} />
          {errText("topic", topic.err)}
        </div>
        <div>
          <label htmlFor={IDS.companyCount} className="ip-label">Company size{req}</label>
          <Listbox id={IDS.companyCount} label="Company size" options={COMPANY_COUNTS} value={values.companyCount} placeholder="Select company size" invalid={!!size.err}
            describedBy={size.aria["aria-describedby"]} onChange={(v) => set("companyCount", v)} onBlur={() => blur("companyCount")} />
          {errText("companyCount", size.err)}
        </div>
      </div>
      <AnimatePresence initial={false}>
        {values.topic === OTHER_TOPIC && (
          <motion.div key="other" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }} style={{ overflow: "hidden" }}>
            <label htmlFor={IDS.otherTopic} className="ip-label">Your topic{req}</label>
            <input id={IDS.otherTopic} name="otherTopic" required maxLength={LIMITS.otherTopic[1] + 10} className={input} value={values.otherTopic}
              onChange={(e) => set("otherTopic", e.target.value)} onBlur={() => blur("otherTopic")} {...other.aria} />
            {errText("otherTopic", other.err)}
          </motion.div>
        )}
      </AnimatePresence>
      <div>
        <label htmlFor={IDS.message}className="ip-label">How can we help?{req}</label>
        <textarea id={IDS.message} name="message" required rows={5} className={input} value={values.message}
          onChange={(e) => set("message", e.target.value)} onBlur={() => blur("message")} {...message.aria} />
        {errText("message", message.err)}
        <p className="cf-count" data-near={count > 900 && count <= LIMITS.message[1] ? "" : undefined} data-over={count > LIMITS.message[1] ? "" : undefined}>{count} / {LIMITS.message[1]}</p>
      </div>
      <button type="submit" disabled={status === "sending"} className="btn-primary w-full sm:w-auto sm:justify-self-start">
        {status === "sending" ? "Sending…" : formId ? "Submit" : "Open In Email"}
      </button>
      <p className={`text-sm ${status === "sent" ? "font-semibold text-mint-600" : "text-ink-500"}`} aria-live="polite">
        {status === "sent" ? "Thank you! Your message was delivered. We'll get back to you soon."
          : status === "failed" ? "Please fix the highlighted fields and try again."
          : status === "emailed" ? `Your email app should open with the message ready. It is not sent until you press send. You can also write to ${SITE.salesEmail}.`
          : ""}
      </p>
      {status === "undelivered" && (
        <p className="cf-error" role="alert">We couldn&apos;t deliver your message. <button type="submit" className="demo-link">Retry</button> or <a className="demo-link" href={mailtoHref()}>email it to {SITE.salesEmail}</a>.</p>
      )}
    </form>
    </MotionConfig>
  );
}
