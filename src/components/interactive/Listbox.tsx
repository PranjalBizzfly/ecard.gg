"use client";

import { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, ChevronDown } from "lucide-react";

/**
 * Animated single-choice dropdown (replaces the browser select). Keyboard: Arrow keys, Home/End,
 * Enter or Space to choose, Escape to close, letters jump to a matching option. Follows the
 * WAI-ARIA select-only combobox pattern. Motion is skipped for visitors who prefer reduced motion
 * (ContactForm wraps it in MotionConfig reducedMotion).
 */
export function Listbox({ id, label, options, value, onChange, onBlur, placeholder = "Select", invalid, describedBy }: {
  id: string; label: string; options: readonly string[]; value: string; onChange: (v: string) => void;
  onBlur?: () => void; placeholder?: string; invalid?: boolean; describedBy?: string;
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const wrap = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const typed = useRef({ text: "", at: 0 });
  const uid = useId();
  const listId = `${uid}-list`;

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent | TouchEvent) => { if (!wrap.current?.contains(e.target as Node)) { setOpen(false); onBlur?.(); } };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("touchstart", onDown); };
  }, [open, onBlur]);

  useEffect(() => {
    if (open) list.current?.querySelector<HTMLElement>(`[data-i="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  const show = () => { setActive(Math.max(0, options.indexOf(value))); setOpen(true); };
  const close = () => { setOpen(false); onBlur?.(); };
  const choose = (v: string) => { onChange(v); setOpen(false); btn.current?.focus(); };

  const onKey = (e: React.KeyboardEvent) => {
    const last = options.length - 1;
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) { e.preventDefault(); show(); }
      return;
    }
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(last, a + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(0, a - 1)); }
    else if (e.key === "Home") { e.preventDefault(); setActive(0); }
    else if (e.key === "End") { e.preventDefault(); setActive(last); }
    else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); choose(options[active]); }
    else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); btn.current?.focus(); }
    else if (e.key === "Tab") close();
    else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
      const t = typed.current, now = Date.now();
      t.text = now - t.at < 700 ? t.text + e.key.toLowerCase() : e.key.toLowerCase();
      t.at = now;
      const hit = options.findIndex((o) => o.toLowerCase().startsWith(t.text));
      if (hit >= 0) setActive(hit);
    }
  };

  return (
    <div className="lb-wrap" ref={wrap}>
      <button ref={btn} id={id} type="button" role="combobox" className="ip-control lb-btn" aria-haspopup="listbox" aria-expanded={open} aria-controls={listId}
        aria-label={`${label}: ${value || placeholder}`} aria-invalid={invalid || undefined} aria-describedby={describedBy}
        aria-activedescendant={open ? `${uid}-o${active}` : undefined}
        onClick={() => (open ? close() : show())} onKeyDown={onKey} onBlur={(e) => { if (!wrap.current?.contains(e.relatedTarget as Node)) { setOpen(false); onBlur?.(); } }}>
        <span className={value ? "" : "lb-placeholder"}>{value || placeholder}</span>
        <ChevronDown aria-hidden className="lb-chev" data-open={open ? "" : undefined} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.ul ref={list} id={listId} role="listbox" aria-label={label} className="lb-pop"
            initial={{ opacity: 0, y: -6, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}>
            {options.map((o, i) => (
              <li key={o} id={`${uid}-o${i}`} data-i={i} role="option" aria-selected={o === value} className={`lb-opt${i === active ? " is-active" : ""}`}
                onMouseEnter={() => setActive(i)} onMouseDown={(e) => e.preventDefault()} onClick={() => choose(o)}>
                <span>{o}</span>{o === value && <Check aria-hidden />}
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
