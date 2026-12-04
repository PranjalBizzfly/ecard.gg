"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties } from "react";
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
      if (ref.current?.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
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

  // After choosing a mega-menu link, drop focus so :focus-within doesn't keep the panel open.
  const closeMega = () => { setOpen(null); (document.activeElement as HTMLElement | null)?.blur(); };

  return (
    <header className="site-header" ref={ref}>
      {h.topbar && !isPlaceholder(h.topbar.text) ? (
        <MdA l={h.topbar.link ?? { label: "" }} className="hdr-announce">
          {h.topbar.text}{h.topbar.link?.label && <> {h.topbar.link.label}</>} <ArrowRight className="inline size-3" aria-hidden />
        </MdA>
      ) : (
        <Link href="/new-telegram-bot" className="hdr-announce">
          <span className="mr-2 rounded-full bg-brand-600 px-2 py-0.5 font-semibold text-white">New</span>
          Telegram bot: snap a card, it&apos;s saved and emailed <ArrowRight className="inline size-3" aria-hidden />
        </Link>
      )}
      <div className="nav-wrap">
        <Logo />
        <nav aria-label="Primary" className="contents">
          {mdNav ? (
            <ul className="nav">
              {mdNav.map((n) => n.children?.length ? (
                <li key={n.label} className="mega-host" data-open={open === n.label ? "" : undefined}>
                  <button type="button" className="nav-link" aria-expanded={open === n.label} aria-haspopup="true" onClick={() => setOpen(open === n.label ? null : n.label)}>
                    {n.label} <ChevronDown aria-hidden />
                  </button>
                  <div className="mega" style={{ width: "min(960px, 100vw - 32px)" }}>
                    <ul className="mega-cols" style={{ "--cols": 3 } as CSSProperties}>
                      {n.children.map((c) => <li key={c.label} className="mg"><MdA l={c} className="!flex rounded-xl !px-2 !py-2.5 font-semibold text-ink-950 hover:bg-[var(--brand-soft)]" /></li>)}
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
            {NAV.map((g) => {
              const active = g.items.some((it) => isCurrent(pathname, it.href)) || (g.footer ? isCurrent(pathname, g.footer.href) : false);
              return (
                <li key={g.label} className="mega-host" data-open={open === g.label ? "" : undefined}>
                  <button
                    type="button"
                    className={`nav-link${active ? " current" : ""}`}
                    aria-expanded={open === g.label}
                    aria-haspopup="true"
                    onClick={() => setOpen(open === g.label ? null : g.label)}
                  >
                    {g.label} <ChevronDown aria-hidden />
                  </button>
                  <div className="mega" style={{ width: "min(960px, 100vw - 32px)" }}>
                    <ul className="mega-cols" style={{ "--cols": 3 } as CSSProperties}>
                      {g.items.map((it) => (
                        <li key={it.href} className="mg">
                          <Link href={it.href} onClick={closeMega} className="!flex items-start gap-3 rounded-xl !px-2 !py-2.5 hover:bg-[var(--brand-soft)]">
                            {it.icon && <span className="mg-ic"><Icon name={it.icon} /></span>}
                            <span className="min-w-0">
                              <span className="block font-semibold text-ink-950">{it.label}</span>
                              {it.desc && <span className="mg-desc">{it.desc}</span>}
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                    {g.footer && (
                      <div className="mega-foot">
                        <span>{g.label}</span>
                        <Link href={g.footer.href} onClick={closeMega}>{g.footer.label} <ArrowRight className="size-4" aria-hidden /></Link>
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
            <li>
              <Link href="/pricing" className={`nav-link${isCurrent(pathname, "/pricing") ? " current" : ""}`}>Pricing</Link>
            </li>
          </ul>
          )}
        </nav>
        <div className="nav-actions">
          <button type="button" className="hdr-search hidden md:inline-flex" onClick={() => { setOpen(null); setSearch(true); }} aria-label="Search the site" aria-keyshortcuts="/">
            <Search aria-hidden /> <span>{h.search_placeholder && !isPlaceholder(h.search_placeholder) ? h.search_placeholder : "Search"}</span> <kbd>/</kbd>
          </button>
          <button type="button" className="icon-btn md:hidden" onClick={() => setSearch(true)} aria-label="Search the site">
            <Search aria-hidden />
          </button>
          <ThemeToggle />
          <Link href="/contact" className="hdr-contact hidden 2xl:inline-flex">Contact</Link>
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
              <Link href="/contact" className="m-group block px-3.5 py-2.75 font-bold text-ink-950">Contact</Link>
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
