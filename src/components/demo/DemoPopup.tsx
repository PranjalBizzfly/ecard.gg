"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import { DEMO } from "@/content/demo";
import { DemoForm } from "./DemoForm";

/**
 * Opens the booking form in a popup for every link to /book-a-demo. The links stay real links,
 * so new-tab clicks and visitors without JavaScript reach the full page.
 */
export function DemoPopup() {
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const [last, setLast] = useState(pathname);
  if (last !== pathname) { setLast(pathname); setOpen(false); }

  useEffect(() => {
    // Capture phase on window: runs before next/link, which then leaves the click alone.
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element).closest?.("a");
      if (!a || a.target === "_blank" || a.getAttribute("href") !== DEMO.path || window.location.pathname === DEMO.path) return;
      e.preventDefault();
      setOpen(true);
    };
    window.addEventListener("click", onClick, true);
    return () => window.removeEventListener("click", onClick, true);
  }, []);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    else if (!open && d.open) d.close();
    document.documentElement.style.overflow = open ? "hidden" : "";
  }, [open]);

  return (
    <dialog ref={ref} className="demo-dialog" aria-label="Book a demo" onClose={() => setOpen(false)} onMouseDown={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
      {open && (
        <div className="demo-box">
          <div className="demo-head">
            <h2>Book A Demo</h2>
            <button type="button" className="icon-btn" aria-label="Close" onClick={() => setOpen(false)}><X aria-hidden /></button>
          </div>
          <DemoForm />
        </div>
      )}
    </dialog>
  );
}
