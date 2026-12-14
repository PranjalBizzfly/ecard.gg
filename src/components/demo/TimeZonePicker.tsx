"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { searchZones, type ZoneOption } from "@/lib/zones";

/** Searchable Country / Time Zone picker: country name or code, city, zone (EST) or UTC offset. */
export function TimeZonePicker({ zones, value, onChange, id }: { zones: ZoneOption[]; value: ZoneOption; onChange: (zone: string) => void; id: string }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const wrap = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const listId = useId();
  const results = useMemo(() => searchZones(zones, query), [zones, query]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", onDown);
    search.current?.focus();
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);
  useEffect(() => { list.current?.querySelector(`[data-i="${active}"]`)?.scrollIntoView({ block: "nearest" }); }, [active, open]);

  const show = () => { setQuery(""); setActive(Math.max(0, zones.findIndex((z) => z.zone === value.zone))); setOpen(true); };
  const close = () => { setOpen(false); button.current?.focus(); };
  const choose = (z: ZoneOption) => { onChange(z.zone); close(); };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(results.length - 1, a + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(0, a - 1)); }
    else if (e.key === "Enter") { e.preventDefault(); if (results[active]) choose(results[active]); }
    // preventDefault also stops the surrounding <dialog> from closing.
    else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); }
    else if (e.key === "Tab") setOpen(false);
  };

  return (
    <div ref={wrap} className="tz">
      <button ref={button} id={id} type="button" className="ip-control tz-btn" aria-haspopup="listbox" aria-expanded={open} aria-label={`Country / Time Zone: ${value.label}`}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={(e) => { if (e.key === "ArrowDown") { e.preventDefault(); show(); } }}>
        <span className="tz-code" aria-hidden>{value.iso || "--"}</span>
        <span className="tz-name"><b>{value.country}</b> {value.city}</span>
        <span className="tz-chip">{value.abbr ? `${value.abbr} · ` : ""}{value.offset}</span>
        <ChevronDown className="size-4 opacity-60" aria-hidden />
      </button>
      {open && (
        <div className="tz-pop">
          <input ref={search} className="ip-control tz-search" placeholder="Search country, code, city, zone or UTC offset" aria-label="Search time zones"
            role="combobox" aria-expanded="true" aria-controls={listId} aria-autocomplete="list" aria-activedescendant={results[active] ? `${listId}-${active}` : undefined}
            value={query} onChange={(e) => { setQuery(e.target.value); setActive(0); }} onKeyDown={onKey} />
          <ul ref={list} id={listId} role="listbox" aria-label="Time zones" className="tz-list">
            {results.length === 0 && <li className="tz-empty">No matching time zone</li>}
            {results.map((z, i) => (
              <li key={z.zone} id={`${listId}-${i}`} data-i={i} role="option" aria-selected={z.zone === value.zone} className={`tz-opt${i === active ? " is-active" : ""}`}
                onMouseEnter={() => setActive(i)} onMouseDown={(e) => e.preventDefault()} onClick={() => choose(z)}>
                <span>{z.label}</span>
                {z.zone === value.zone && <Check className="size-4" aria-hidden />}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
