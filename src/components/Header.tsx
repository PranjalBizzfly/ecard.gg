"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Menu, X, ArrowRight, Search } from "lucide-react";
import { SearchPalette, type SearchEntry } from "./SearchPalette";
import { Logo } from "./Logo";
import { Icon } from "./Icon";
import { NAV } from "./nav";
import { ThemeToggle } from "./ThemeToggle";
import { SITE } from "@/content/site";
import { isPlaceholder, useSiteContent, type MdLink } from "@/lib/md";

/** Built-in header buttons (Master Dashboard can replace them; [] hides them all). */
const BUILT_IN_BUTTONS: MdLink[] = [{ label: "Sign In", url: SITE.signIn, plain: true }, { label: "Start Free", url: SITE.signUp, primary: true }];
const MdA = ({ l, className, children }: { l: MdLink; className?: string; children?: React.ReactNode }) =>
  l.url ? <a href={l.url} className={className} {...(l.new_tab && { target: "_blank", rel: "noopener noreferrer" })}>{children ?? l.label}</a> : <span className={className}>{children ?? l.label}</span>;

/** DOM id of a dropdown panel, for aria-controls. */
const panelId = (label: string) => `mega-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

const isCurrent = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`);

/** Site header — reference spec §2: sticky blurred bar, centred inline nav with mega panels (≥1280px), pill actions, side-sheet mobile menu. */
export function Header({ searchIndex }: { searchIndex: SearchEntry[] }) {
  const [open, setOpen] = useState<string | null>(null);
  const [mobile, setMobile] = useState(false);
  const [search, setSearch] = useState(false);
  const pathname = usePathname();
  const ref = useRef<HTMLElement>(null);
  // Header content from Master Dashboard (Site content → Header), else the built-in header.
  const h = useSiteContent().header ?? {};
  const buttons = h.buttons ?? BUILT_IN_BUTTONS;
  const mdNav = h.nav;

  const openedAt = useRef(0);
  const leaveTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const quiet = useRef(false);

  // Close menus on navigation (state adjusted during render, per React docs), outside click and Escape.
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) { setLastPath(pathname); setOpen(null); setMobile(false); }
  useEffect(() => {
    const onDown = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(null); };
    const onKey = (e: KeyboardEvent) => {
      // "/" opens search (reference behaviour) unless the visitor is typing in a field.
      const el = e.target as HTMLElement;
      const typing = el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName);
      if (e.key === "/" && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); setOpen(null); setSearch(true); return; }
      if (e.key !== "Escape") return;
      setOpen(null); setMobile(false);
      // Focus goes back to the dropdown's trigger without reopening it.
      const trigger = (document.activeElement as HTMLElement | null)?.closest(".mega-host")?.querySelector<HTMLButtonElement>(":scope > button");
      if (trigger) { quiet.current = true; trigger.focus(); quiet.current = false; }
    };
    const onScroll = () => document.documentElement.toggleAttribute("data-scrolled", window.scrollY > 8);
    onScroll();
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);
  useEffect(() => { document.body.style.overflow = mobile ? "hidden" : ""; }, [mobile]);

  const show = (label: string, at: number) => {
    clearTimeout(leaveTimer.current);
    if (open !== label) openedAt.current = at;
    setOpen(label);
  };
  /** Hover, focus and click behaviour shared by every dropdown. */
  const host = (label: string) => ({
    "data-open": open === label ? "" : undefined,
    onPointerEnter: (e: React.PointerEvent) => { if (e.pointerType === "mouse") show(label, e.timeStamp); },
    onPointerLeave: (e: React.PointerEvent) => {
      if (e.pointerType === "mouse") leaveTimer.current = setTimeout(() => setOpen((o) => (o === label ? null : o)), 180);
    },
    onFocus: (e: React.FocusEvent) => { if (!quiet.current) show(label, e.timeStamp); },
    onBlur: (e: React.FocusEvent) => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen((o) => (o === label ? null : o)); },
  });
  const trigger = (label: string) => ({
    "aria-expanded": open === label,
    "aria-haspopup": true,
    "aria-controls": panelId(label),
    // A click straight after hover or focus keeps the menu open.
    onClick: (e: React.MouseEvent) => (open === label && e.timeStamp - openedAt.current > 500 ? setOpen(null) : show(label, e.timeStamp)),
  });

  // After choosing a mega-menu link, close the panel and drop focus.
  const closeMega = () => { setOpen(null); (document.activeElement as HTMLElement | null)?.blur(); };

  return (
    <header className="site-header" ref={ref}>
      <div className="nav-wrap">
        <Logo />
        <nav aria-label="Primary" className="contents">
          {mdNav ? (
            <ul className="nav">
              {mdNav.map((n) => n.children?.length ? (
                <li key={n.label} className="mega-host" {...host(n.label)}>
                  <button type="button" className="nav-link" {...trigger(n.label)}>
                    {n.label} <ChevronDown aria-hidden />
                  </button>
                  <div className="mega" id={panelId(n.label)}>
                    <div className="mega-head"><b>{n.label}</b><span>{n.children.length}</span></div>
                    <ul className="mega-cols">
                      {n.children.map((c) => <li key={c.label}><MdA l={c} className="mega-tile" /></li>)}
                    </ul>
                  </div>
                </li>
              ) : <li key={n.label}><MdA l={n} className={`nav-link${n.url && isCurrent(pathname, n.url) ? " current" : ""}`} /></li>)}
            </ul>
          ) : (
          <ul className="nav">
            <li>
              <Link href="/" className={`nav-link${pathname === "/" ? " current" : ""}`}>Home</Link>
            </li>
            <li className="hdr-about-item">
              <Link href="/about" className={`nav-link${isCurrent(pathname, "/about") ? " current" : ""}`}>About</Link>
            </li>
            {NAV.map((g) => {
              const active = g.items.some((it) => isCurrent(pathname, it.href)) || (g.footer ? isCurrent(pathname, g.footer.href) : false);
              return (
                <li key={g.label} className="mega-host" {...host(g.label)}>
                  <button type="button" className={`nav-link${active ? " current" : ""}`} {...trigger(g.label)}>
                    {g.label} <ChevronDown aria-hidden />
                  </button>
                  <div className="mega" id={panelId(g.label)}>
                    <div className="mega-head"><b>{g.label}</b><span>{g.items.length}</span></div>
                    <ul className="mega-cols">
                      {g.items.map((it) => (
                        <li key={it.href}>
                          <Link href={it.href} onClick={closeMega} className="mega-tile">
                            {it.icon && <span className="mg-ic"><Icon name={it.icon} /></span>}
                            <span className="min-w-0 flex-1">
                              <span className="block font-semibold text-ink-950">{it.label}</span>
                              {it.desc && <span className="mg-desc">{it.desc}</span>}
                            </span>
                            <ArrowRight className="mega-arrow" aria-hidden />
                          </Link>
                        </li>
                      ))}
                    </ul>
                    {g.footer && (
                      <div className="mega-foot">
                        <Link href={g.footer.href} onClick={closeMega}>View All {g.label} <ArrowRight className="size-4" aria-hidden /></Link>
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
            <li>
              <Link href="/pricing" className={`nav-link${isCurrent(pathname, "/pricing") ? " current" : ""}`}>Pricing</Link>
            </li>
            <li className="hdr-contact-item">
              <Link href="/contact" className={`nav-link${isCurrent(pathname, "/contact") ? " current" : ""}`}>Contact Us</Link>
            </li>
          </ul>
          )}
        </nav>
        <div className="nav-actions">
          <Link href="/book-a-demo" className="hdr-demo">Book A Demo</Link>
          <button type="button" className="hdr-search hidden md:inline-flex" onClick={() => { setOpen(null); setSearch(true); }} aria-label="Search the site" aria-keyshortcuts="/">
            <Search aria-hidden /> <span>{h.search_placeholder && !isPlaceholder(h.search_placeholder) ? h.search_placeholder : "Search"}</span> <kbd>/</kbd>
          </button>
          <button type="button" className="icon-btn md:hidden" onClick={() => setSearch(true)} aria-label="Search the site">
            <Search aria-hidden />
          </button>
          <ThemeToggle />
          {buttons.map((b) => b.primary
            ? <MdA key={b.label} l={b} className="hdr-cta hidden sm:inline-flex">{b.label} <span className="hdr-cta-ic"><ArrowRight aria-hidden /></span></MdA>
            : <MdA key={b.label} l={b} className="hdr-login hidden xl:inline-flex" />)}
          <button type="button" className="icon-btn xl:hidden" aria-label="Open menu" aria-expanded={mobile} onClick={() => setMobile(true)}>
            <Menu aria-hidden />
          </button>
        </div>
      </div>

      {mobile && createPortal(
        <>
          <div className="m-backdrop xl:hidden" onClick={() => setMobile(false)} aria-hidden />
          <div className="m-sheet xl:hidden" role="dialog" aria-modal="true" aria-label="Menu">
            <div className="m-sheet-head">
              <Logo />
              <button type="button" className="icon-btn" aria-label="Close menu" onClick={() => setMobile(false)}>
                <X aria-hidden />
              </button>
            </div>
            <nav aria-label="Mobile" className="space-y-1.5 p-3">
              {mdNav ? mdNav.map((n) => n.children?.length ? (
                <details key={n.label} className="m-group">
                  <summary>{n.label} <ChevronDown aria-hidden /></summary>
                  <ul className="px-2 pb-2">{n.children.map((c) => <li key={c.label}><MdA l={c} /></li>)}</ul>
                </details>
              ) : <MdA key={n.label} l={n} className="m-group block px-3.5 py-2.75 font-bold text-ink-950" />) : <>
              <Link href="/" className="m-group block px-3.5 py-2.75 font-bold text-ink-950">Home</Link>
              {NAV.map((g) => (
                <details key={g.label} className="m-group">
                  <summary>{g.label} <ChevronDown aria-hidden /></summary>
                  <ul className="px-2 pb-2">
                    {g.items.map((it) => (
                      <li key={it.href}>
                        <Link href={it.href}>
                          {it.icon && <span className="mg-ic"><Icon name={it.icon} /></span>}
                          {it.label}
                        </Link>
                      </li>
                    ))}
                    {g.footer && (
                      <li><Link href={g.footer.href} className="mg-all">{g.footer.label} <ArrowRight className="size-4" aria-hidden /></Link></li>
                    )}
                  </ul>
                </details>
              ))}
              <Link href="/pricing" className="m-group block px-3.5 py-2.75 font-bold text-ink-950">Pricing</Link>
              </>}
              <Link href="/contact" className="m-group block px-3.5 py-2.75 font-bold text-ink-950">Contact Us</Link>
              <Link href="/about" className="m-group block px-3.5 py-2.75 font-bold text-ink-950">About</Link>
              <Link href="/book-a-demo" onClick={() => setMobile(false)} className="m-group block px-3.5 py-2.75 font-bold text-ink-950">Book A Demo</Link>
              <div className="grid grid-cols-2 gap-2 pt-2">
                {buttons.map((b) => <MdA key={b.label} l={b} className={b.primary ? "btn-primary" : "btn-ghost"} />)}
              </div>
            </nav>
          </div>
        </>,
        document.body,
      )}
      <SearchPalette index={searchIndex} open={search} onClose={() => setSearch(false)} />
    </header>
  );
}
