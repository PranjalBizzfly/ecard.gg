"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { CalendarCheck, CheckCircle2, ChevronLeft, ChevronRight } from "lucide-react";
import { DEMO } from "@/content/demo";
import { DEFAULT_COUNTRY, cleanPhone, phonePlaceholder } from "@/content/countries";
import { SITE } from "@/content/site";
import { CountrySelect } from "../interactive/CountrySelect";
import { TimeZonePicker } from "./TimeZonePicker";
import { DEMO_FIELDS, dateRange, isBookable, validateDemoField, validateDemo, type DemoField, type DemoValues } from "@/lib/demo-validation";
import { allZones, zoneOption } from "@/lib/zones";
import { addDays, formatIn, weekday, zonedToUtc } from "@/lib/tz";
import { useIsClient } from "@/lib/use-client";
import { mockSend } from "@/lib/mock-send";

/** Frontend only for now (src/lib/mock-send.ts): nothing is sent; the confirmation repeats the chosen slot. */
type Status = { state: "idle" | "sending" } | { state: "sent"; day: string; business: string; visitor?: string; zone: string };
const WEEK = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const monthName = (m: string) => new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${m}-01T00:00:00Z`));
const Req = () => <span className="req" aria-hidden> *</span>;

/** Calendar, zones and "today" all depend on the browser, so the form renders after hydration. */
export function DemoForm() {
  return useIsClient() ? <Form /> : <p className="demo-wait">Loading the booking form… If it does not appear, email <a href={`mailto:${SITE.salesEmail}`}>{SITE.salesEmail}</a>.</p>;
}

function Form() {
  const uid = useId();
  const id = (f: string) => `${uid}-${f}`;
  const [now] = useState(() => new Date());
  const range = dateRange(now);
  const blank = (): DemoValues => ({ name: "", email: "", country: DEFAULT_COUNTRY, phone: "", company: "", notes: "", date: "", time: "", timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || DEMO.timeZone });
  const [v, setV] = useState<DemoValues>(blank);
  const [touched, setTouched] = useState<Partial<Record<DemoField, boolean>>>({});
  const [tried, setTried] = useState(false);
  const [status, setStatus] = useState<Status>({ state: "idle" });
  const done = useRef<HTMLDivElement>(null);
  useEffect(() => { if (status.state === "sent") done.current?.focus(); }, [status.state]);
  const [month, setMonth] = useState(range.min.slice(0, 7));

  // Offsets and abbreviations follow the selected date, so daylight saving is right for that day.
  const onDate = useMemo(() => zonedToUtc(v.date || range.min, "12:00", DEMO.timeZone), [v.date, range.min]);
  const zones = useMemo(() => allZones(onDate, [v.timeZone]), [onDate, v.timeZone]);
  const zone = zoneOption(v.timeZone, onDate);
  const myAbbr = zone.abbr || zone.offset;
  const bizAbbr = DEMO.zoneAbbr;
  // A visitor whose clock matches the business zone needs no second time or toggle.
  const sameTime = formatIn(onDate, v.timeZone, true) === formatIn(onDate, DEMO.timeZone, true);
  const dayLabel = (d: string) => new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${d}T00:00:00Z`));
  const periods = [
    { label: "Morning", slots: DEMO.slots.filter((t) => t < "12:00") },
    { label: "Afternoon", slots: DEMO.slots.filter((t) => t >= "12:00") },
  ].filter((p) => p.slots.length);

  const set = (f: DemoField, value: string) => setV((s) => ({ ...s, [f]: value }));
  const blur = (f: DemoField) => () => setTouched((t) => ({ ...t, [f]: true }));
  // Email waits for blur, so half-typed addresses are not flagged.
  const err = (f: DemoField) => {
    const e = validateDemoField(f, v[f], v, now);
    return e && (tried || touched[f] || (v[f].trim() !== "" && f !== "email")) ? e : undefined;
  };
  const aria = (f: DemoField) => ({ "aria-invalid": !!err(f), "aria-describedby": err(f) ? id(`${f}-e`) : undefined });
  const msg = (f: DemoField) => (err(f) ? <p id={id(`${f}-e`)} className="cf-error">{err(f)}</p> : null);

  const slotAt = (t: string, date = v.date || range.min) => zonedToUtc(date, t, DEMO.timeZone);
  const myTime = (at: Date) => {
    const day = (z: string) => new Intl.DateTimeFormat("en-CA", { timeZone: z }).format(at);
    const diff = day(v.timeZone) === day(DEMO.timeZone) ? "" : ` (${new Intl.DateTimeFormat("en-US", { timeZone: v.timeZone, weekday: "short" }).format(at)})`;
    return formatIn(at, v.timeZone) + diff;
  };
  const chosen = v.date && v.time ? slotAt(v.time, v.date) : null;

  const first = `${month}-01`;
  const lead = weekday(first);
  const inMonth = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)), 0)).getUTCDate();
  const days = Array.from({ length: Math.ceil((lead + inMonth) / 7) * 7 }, (_, i) => addDays(first, i - lead));
  const shift = (n: number) => { const d = new Date(`${first}T00:00:00Z`); d.setUTCMonth(d.getUTCMonth() + n); setMonth(d.toISOString().slice(0, 7)); };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTried(true);
    const errors = validateDemo(v);
    const bad = DEMO_FIELDS.find((f) => errors[f]);
    if (bad) { document.getElementById(id(bad))?.focus(); return; }
    setStatus({ state: "sending" });
    await mockSend();
    const at = slotAt(v.time, v.date);
    setStatus({
      state: "sent",
      day: new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: DEMO.timeZone }).format(at),
      business: `${formatIn(at, DEMO.timeZone)} ${bizAbbr}`,
      visitor: sameTime ? undefined : `${formatIn(at, v.timeZone, true)} ${myAbbr}`,
      zone: v.timeZone,
    });
    setV(blank());
    setTouched({});
    setTried(false);
  };

  if (status.state === "sent") {
    return (
      <div ref={done} tabIndex={-1} className="form-done" role="status">
        <span className="form-done-ic" aria-hidden><CheckCircle2 /></span>
        <h3>Demo Request Received</h3>
        <dl className="form-done-slot">
          <div><dt>Date</dt><dd>{status.day}</dd></div>
          <div><dt>Time</dt><dd>{status.business} ({DEMO.zoneName} time)</dd></div>
          {status.visitor && <div><dt>Your time</dt><dd>{status.visitor}</dd></div>}
          <div><dt>Time zone</dt><dd>{status.zone}</dd></div>
        </dl>
        <p>This is a frontend demo preview and is not connected to a backend yet, so the booking was not sent. To book for real, email <a href={`mailto:${SITE.salesEmail}`}>{SITE.salesEmail}</a>.</p>
        <button type="button" className="btn-ghost" onClick={() => setStatus({ state: "idle" })}>Book Another Demo</button>
      </div>
    );
  }

  return (
    <form noValidate onSubmit={submit} className="demo">
      <fieldset className="demo-col">
        <legend><span className="demo-step" aria-hidden>1</span>Your Details</legend>
        <div>
          <label className="ip-label" htmlFor={id("name")}>Name<Req /></label>
          <input id={id("name")} required autoComplete="name" maxLength={70} placeholder="Your full name" className="ip-control" value={v.name} onChange={(e) => set("name", e.target.value.replace(/\p{Nd}/gu, ""))} onBlur={blur("name")} {...aria("name")} />
          {msg("name")}
        </div>
        <div>
          <label className="ip-label" htmlFor={id("email")}>Work email<Req /></label>
          <input id={id("email")} required type="email" autoComplete="email" placeholder="name@company.com" className="ip-control" value={v.email} onChange={(e) => set("email", e.target.value)} onBlur={blur("email")} {...aria("email")} />
          {msg("email")}
        </div>
        <div>
          <label className="ip-label" htmlFor={id("phone")}>Phone<Req /></label>
          <div className="cc-row">
            <CountrySelect id={id("country")} value={v.country} onChange={(iso) => set("country", iso)} />
            <input id={id("phone")} required type="tel" inputMode="numeric" autoComplete="tel-national" placeholder={phonePlaceholder(v.country)} className="ip-control min-w-0 flex-1"
              value={v.phone} onChange={(e) => set("phone", cleanPhone(v.country, e.target.value))} onBlur={blur("phone")} {...aria("phone")} />
          </div>
          {msg("phone")}
        </div>
        <div>
          <label className="ip-label" htmlFor={id("company")}>Company <span className="text-ink-500">(optional)</span></label>
          <input id={id("company")} autoComplete="organization" placeholder="Your company name" className="ip-control" value={v.company} onChange={(e) => set("company", e.target.value)} onBlur={blur("company")} {...aria("company")} />
          {msg("company")}
        </div>
        <div>
          <label className="ip-label" htmlFor={id("notes")}>Notes <span className="text-ink-500">(optional)</span></label>
          <textarea id={id("notes")} rows={3} placeholder="What would you like to see?" className="ip-control" value={v.notes} onChange={(e) => set("notes", e.target.value)} onBlur={blur("notes")} {...aria("notes")} />
          {msg("notes")}
        </div>
      </fieldset>

      <fieldset className="demo-col">
        <legend><span className="demo-step" aria-hidden>2</span>Appointment</legend>
        <p className="demo-help">{sameTime ? `Times are ${DEMO.zoneName} time (${bizAbbr}).` : `Each slot shows your time (${myAbbr}) and ${DEMO.zoneName} time (${bizAbbr}).`}</p>
        <div>
          <span className="ip-label">Country / Time Zone</span>
          <TimeZonePicker id={id("timeZone")} zones={zones} value={zone} onChange={(z) => set("timeZone", z)} />
          {msg("timeZone")}
        </div>
        <div className="demo-pick">
          <div className="cal" id={id("date")} tabIndex={-1} role="group" aria-label="Date">
            <div className="cal-head">
              <button type="button" aria-label="Previous month" disabled={month <= range.min.slice(0, 7)} onClick={() => shift(-1)}><ChevronLeft className="size-4" aria-hidden /></button>
              <b aria-live="polite">{monthName(month)}</b>
              <button type="button" aria-label="Next month" disabled={month >= range.max.slice(0, 7)} onClick={() => shift(1)}><ChevronRight className="size-4" aria-hidden /></button>
            </div>
            <div className="cal-grid">
              {WEEK.map((d) => <span key={d} aria-hidden>{d}</span>)}
              {days.map((d) => d.startsWith(month)
                ? <button key={d} type="button" disabled={!isBookable(d, now)} aria-pressed={v.date === d} aria-label={d} data-today={d === range.min ? "" : undefined} onClick={() => set("date", d)}>{Number(d.slice(8))}</button>
                : <span key={d} />)}
            </div>
          </div>
          <div className="slots" id={id("time")} tabIndex={-1} role="group" aria-label="Time">
            <p className="slots-day">{v.date ? dayLabel(v.date) : "Available times"}</p>
            {periods.map((p) => (
              <div key={p.label} className="slots-set">
                <p>{p.label}</p>
                {p.slots.map((t) => {
                  const at = slotAt(t);
                  const biz = `${formatIn(at, DEMO.timeZone)} ${bizAbbr}`;
                  return (
                    <button key={t} type="button" aria-pressed={v.time === t} onClick={() => set("time", t)}>
                      <b>{sameTime ? formatIn(at, DEMO.timeZone) : myTime(at)}</b>
                      {!sameTime && <small>{biz}</small>}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
        {msg("date")}
        {msg("time")}
        <div className="demo-sum" aria-live="polite" data-ready={chosen ? "" : undefined}>
          <CalendarCheck aria-hidden />
          <div>
            {v.time
              ? <>
                  {/* Both zones as soon as a time is picked; the day is added once a date is chosen. */}
                  {!sameTime && <span><b>Your time:</b> {chosen ? formatIn(chosen, v.timeZone, true) : myTime(slotAt(v.time))} {myAbbr}</span>}
                  <span><b>{DEMO.zoneName} time:</b> {formatIn(chosen ?? slotAt(v.time), DEMO.timeZone, !!chosen)} {bizAbbr}</span>
                  {!v.date && <span>Now choose a date.</span>}
                </>
              : <span>{v.date ? "Now choose a time." : "Choose a date and a time."}</span>}
          </div>
        </div>
        <button type="submit" className="btn-primary w-full" disabled={status.state === "sending"}>{status.state === "sending" ? "Sending…" : "Book A Demo"}</button>
      </fieldset>
    </form>
  );
}
