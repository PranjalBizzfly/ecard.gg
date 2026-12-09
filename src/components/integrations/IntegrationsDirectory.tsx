"use client";

import Link from "next/link";
import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ArrowRight, BookOpen, Code2, LayoutGrid, MessageSquarePlus, Search, X } from "lucide-react";
import { Icon } from "@/components/Icon";
import {
  KINDS, LETTERS, LETTER_RE, SORTS, escapeRegExp, letterOf, score, tokens,
  type CategoryDef, type DirectoryItem, type IntegrationKind, type SortId,
} from "@/content/integrations-shared";

const PAGE = 12;
const LIST_PREVIEW = 5;

type StripCell = { title: string; body: string; href: string; cta: string; icon: "request" | "api" | "features" | "guides" };
const STRIP_ICON = { request: MessageSquarePlus, api: Code2, features: LayoutGrid, guides: BookOpen };

export interface IntegrationsDirectoryProps {
  items: DirectoryItem[];
  categories: CategoryDef[];
  popular: { name: string; href: string }[];
  topSearches: { label: string; q: string }[];
  emptyTips: string[];
  strip: StripCell[];
}

/** Wraps every matched word in <mark>. Query words are escaped before use in the pattern. */
function Highlight({ text, words }: { text: string; words: string[] }): ReactNode {
  if (!words.length) return text;
  const re = new RegExp(`(${words.map(escapeRegExp).join("|")})`, "gi");
  const parts = text.split(re);
  return parts.map((p, i) => (i % 2 === 1 ? <mark key={i}>{p}</mark> : <Fragment key={i}>{p}</Fragment>));
}

function reducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function IntegrationsDirectory({ items, categories, popular, topSearches, emptyTips, strip }: IntegrationsDirectoryProps) {
  const [q, setQ] = useState("");
  const [category, setCategory] = useState<string | null>(null);
  const [letter, setLetter] = useState<string | null>(null);
  const [kind, setKind] = useState<IntegrationKind | "all">("all");
  const [sort, setSort] = useState<SortId>("popular");
  const [shown, setShown] = useState(PAGE);
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [ready, setReady] = useState(false);
  const resultsRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const catName = useMemo(() => new Map(categories.map((c) => [c.id, c.name])), [categories]);
  const catCount = useMemo(() => {
    const m = new Map<string, number>();
    for (const it of items) m.set(it.category, (m.get(it.category) ?? 0) + 1);
    return m;
  }, [items]);
  const lettersWithItems = useMemo(() => new Set(items.map((i) => letterOf(i.name))), [items]);
  const words = useMemo(() => tokens(q), [q]);

  // Read shareable filters once on mount (validated), then keep the address in step.
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const pq = p.get("q");
    const pc = p.get("category");
    const pl = p.get("letter");
    /* eslint-disable react-hooks/set-state-in-effect -- one-time read of the shareable URL on mount */
    if (pq) setQ(pq.slice(0, 80));
    if (pc && catName.has(pc)) setCategory(pc);
    if (pl && LETTER_RE.test(pl)) setLetter(pl);
    setReady(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [catName]);

  useEffect(() => {
    if (!ready) return;
    const url = new URL(window.location.href);
    const set = (k: string, v: string | null) => (v ? url.searchParams.set(k, v) : url.searchParams.delete(k));
    set("q", q.trim() || null);
    set("category", category);
    set("letter", letter);
    window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
  }, [q, category, letter, ready]);

  // Filters combine: search + category + letter (+ type tab below). Type-tab counts follow the rest.
  const base = useMemo(() => {
    return items
      .map((item) => ({ item, s: words.length ? score(item, words) : 0 }))
      .filter((r) => (!words.length || r.s > 0) && (!category || r.item.category === category) && (!letter || letterOf(r.item.name) === letter));
  }, [items, words, category, letter]);

  const kindCounts = useMemo(() => {
    const m = new Map<string, number>();
    for (const r of base) m.set(r.item.kind, (m.get(r.item.kind) ?? 0) + 1);
    return m;
  }, [base]);
  const kindsPresent = KINDS.filter((k) => items.some((i) => i.kind === k));

  const results = useMemo(() => {
    const list = base.filter((r) => kind === "all" || r.item.kind === kind);
    const byName = (a: DirectoryItem, b: DirectoryItem) => a.name.localeCompare(b.name);
    const bySort = (a: DirectoryItem, b: DirectoryItem) => {
      if (sort === "az") return byName(a, b);
      if (sort === "category") return (catName.get(a.category) ?? "").localeCompare(catName.get(b.category) ?? "") || byName(a, b);
      return (a.popular ?? 999) - (b.popular ?? 999) || byName(a, b);
    };
    return list.sort((a, b) => (words.length ? b.s - a.s : 0) || bySort(a.item, b.item)).map((r) => r.item);
  }, [base, kind, sort, words, catName]);

  const suggestions = useMemo(() => {
    if (!words.length) return [];
    return items
      .map((item) => ({ item, s: score(item, words) }))
      .filter((r) => r.s > 0)
      .sort((a, b) => b.s - a.s || a.item.name.localeCompare(b.item.name))
      .slice(0, 5)
      .map((r) => r.item);
  }, [items, words]);

  const filtered = !!(q.trim() || category || letter || kind !== "all");
  const visible = results.slice(0, shown);
  const left = results.length - visible.length;
  const sortPhrase = words.length ? "relevance" : SORTS.find((s) => s.id === sort)!.phrase;

  const heading = category
    ? catName.get(category)
    : letter
      ? `Integrations Starting With ${letter}`
      : words.length
        ? `Results For “${q.trim()}”`
        : "All Integrations";

  // Any filter change resets "Load more".
  const reset = () => setShown(PAGE);
  const scrollToResults = () => {
    requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "start" }));
  };
  const changeQ = (v: string) => { setQ(v); reset(); };
  const changeCategory = (c: string | null) => { setCategory(c); reset(); };
  const changeKind = (k: IntegrationKind | "all") => { setKind(k); reset(); };
  const changeSort = (s: SortId) => { setSort(s); reset(); };
  const toggleLetter = (l: string) => { setLetter((cur) => (cur === l ? null : l)); reset(); scrollToResults(); };
  const clearAll = () => { setQ(""); setCategory(null); setLetter(null); setKind("all"); reset(); };

  const toggleList = (k: string) => setOpen((o) => ({ ...o, [k]: !o[k] }));

  return (
    <div className="ixd">
      {/* Search */}
      <div className="ixd-searchwrap" role="search">
        <label className="ixd-search">
          <Search aria-hidden className="ixd-search-ico" />
          <span className="sr-only">Search integrations</span>
          <input
            ref={inputRef}
            type="search"
            value={q}
            onChange={(e) => changeQ(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Escape") { changeQ(""); } }}
            placeholder="Search integrations: Gmail, Claude, Telegram, CSV…"
            autoComplete="off"
            aria-describedby="ixd-count"
          />
          {q && (
            <button type="button" className="ixd-clear" onClick={() => { changeQ(""); inputRef.current?.focus(); }} aria-label="Clear search">
              <X aria-hidden />
            </button>
          )}
        </label>
        {suggestions.length > 0 && (
          <ul className="ixd-suggest" aria-label="Suggested integrations">
            {suggestions.map((s) => (
              <li key={s.slug}>
                <Link href={s.href}>
                  <span className="ixd-suggest-ico"><Icon name={s.icon} className="size-4" /></span>
                  <span className="ixd-suggest-name"><Highlight text={s.name} words={words} /></span>
                  <span className="ixd-suggest-cat">{catName.get(s.category)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Type tabs */}
      <div className="ixd-tabs" role="tablist" aria-label="Integration type">
        {(["all", ...kindsPresent] as const).map((k) => {
          const count = k === "all" ? base.length : kindCounts.get(k) ?? 0;
          return (
            <button key={k} type="button" role="tab" aria-selected={kind === k} aria-controls="ixd-results" className="ixd-tab" onClick={() => changeKind(k)}>
              {k === "all" ? "All" : k} <small>{count}</small>
            </button>
          );
        })}
      </div>

      <div className="ixd-cols">
        {/* Sidebar */}
        <aside className="ixd-side" aria-label="Sort and categories">
          <fieldset className="ixd-sort">
            <legend>Sort Integrations By</legend>
            <div className="ixd-sort-opts">
              {SORTS.map((s) => (
                <label key={s.id} className="ixd-radio">
                  <input type="radio" name="ixd-sort" value={s.id} checked={sort === s.id} onChange={() => changeSort(s.id)} />
                  <span>{s.label}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <nav className="ixd-cats" aria-label="Categories">
            <p className="ixd-side-h">Categories</p>
            <ul>
              <li>
                <button type="button" className="ixd-cat" aria-current={!category ? "true" : undefined} onClick={() => changeCategory(null)}>
                  <span>All Integrations</span> <small>{items.length}</small>
                </button>
              </li>
              {categories.map((c) => (
                <li key={c.id}>
                  <button type="button" className="ixd-cat" aria-current={category === c.id ? "true" : undefined} onClick={() => changeCategory(c.id)}>
                    <span>{c.name}</span> <small>{catCount.get(c.id) ?? 0}</small>
                  </button>
                </li>
              ))}
            </ul>
          </nav>
        </aside>

        {/* Results */}
        <div className="ixd-results" id="ixd-results" ref={resultsRef}>
          <div className="ixd-results-head">
            <div>
              <h2 className="ixd-h2">{heading}</h2>
              {category && <p className="ixd-blurb">{categories.find((c) => c.id === category)?.blurb}</p>}
              <p className="ixd-count" id="ixd-count" aria-live="polite">
                {results.length ? `${1} - ${visible.length} of ${results.length} integrations by ${sortPhrase}` : "0 integrations"}
              </p>
            </div>
            {filtered && <button type="button" className="ixd-clearall" onClick={clearAll}>Clear filters</button>}
          </div>

          {results.length === 0 ? (
            <div className="ixd-empty">
              <p className="ixd-empty-h">No integrations match these filters.</p>
              <p>
                Try a shorter word, or one of these:{" "}
                {emptyTips.map((t, i) => (
                  <Fragment key={t}>
                    <button type="button" className="ixd-tip" onClick={() => { setCategory(null); setLetter(null); setKind("all"); changeQ(t); }}>{t}</button>
                    {i < emptyTips.length - 1 ? ", " : "."}
                  </Fragment>
                ))}
              </p>
              <button type="button" className="ixd-clearall" onClick={clearAll}>Clear filters</button>
            </div>
          ) : (
            <ul className="ixd-grid">
              {visible.map((it) => (
                <li key={it.slug}>
                  <Link href={it.href} className="ixd-card">
                    <span className="ixd-tile" aria-hidden><Icon name={it.icon} className="size-7" /></span>
                    <span className="ixd-card-body">
                      <span className="ixd-card-top">
                        <span className="ixd-card-name"><Highlight text={it.name} words={words} /></span>
                        <span className="ixd-badge">{it.kind}</span>
                      </span>
                      <span className="ixd-card-sum"><Highlight text={it.summary} words={words} /></span>
                      <span className="ixd-card-meta">{catName.get(it.category)} · {it.audience}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}

          {left > 0 && (
            <div className="ixd-more">
              <button type="button" className="ixd-morebtn" onClick={() => setShown((n) => n + PAGE)}>
                Load more ({left} left)
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Looking for something else? */}
      <section className="ixd-else" aria-labelledby="ixd-else-h">
        <h2 id="ixd-else-h" className="ixd-sec-h">Looking For Something Else?</h2>
        <ul className="ixd-strip">
          {strip.map((c) => {
            const I = STRIP_ICON[c.icon];
            return (
              <li key={c.title}>
                <I aria-hidden className="ixd-strip-ico" />
                <h3>{c.title}</h3>
                <p>{c.body}</p>
                <Link href={c.href} className="ixd-strip-link">{c.cta} <ArrowRight aria-hidden /></Link>
              </li>
            );
          })}
        </ul>
      </section>

      {/* A to Z */}
      <section className="ixd-az" aria-labelledby="ixd-az-h">
        <h2 id="ixd-az-h" className="ixd-sec-h">Integrations By Title</h2>
        <div className="ixd-letters">
          {LETTERS.map((l) => {
            const has = lettersWithItems.has(l);
            return (
              <button key={l} type="button" className="ixd-letter" disabled={!has} aria-pressed={has ? letter === l : undefined}
                aria-label={has ? `Integrations starting with ${l}` : `No integrations starting with ${l}`} onClick={() => toggleLetter(l)}>
                {l}
              </button>
            );
          })}
        </div>
      </section>

      {/* Link lists */}
      <section className="ixd-lists" aria-label="More ways to browse">
        <LinkList title="Top Searches" id="searches" open={!!open.searches} onToggle={toggleList}
          items={topSearches.map((t) => ({ key: t.q, node: (
            <button type="button" className="ixd-listbtn" onClick={() => { setCategory(null); setLetter(null); setKind("all"); changeQ(t.q); scrollToResults(); }}>{t.label}</button>
          ) }))} />
        <LinkList title="Popular Integrations" id="popular" open={!!open.popular} onToggle={toggleList}
          items={popular.map((p) => ({ key: p.href, node: <Link href={p.href} className="ixd-listbtn">{p.name}</Link> }))} />
        <LinkList title="Top Integrations By Category" id="cats" open={!!open.cats} onToggle={toggleList}
          items={categories.map((c) => ({ key: c.id, node: (
            <button type="button" className="ixd-listbtn" onClick={() => { setQ(""); setLetter(null); setKind("all"); changeCategory(c.id); scrollToResults(); }}>{c.name}</button>
          ) }))} />
      </section>
    </div>
  );
}

function LinkList({ title, id, items, open, onToggle }: {
  title: string; id: string; items: { key: string; node: ReactNode }[]; open: boolean; onToggle: (k: string) => void;
}) {
  const list = open ? items : items.slice(0, LIST_PREVIEW);
  return (
    <div className="ixd-list">
      <h2 className="ixd-list-h">{title}</h2>
      <ul id={`ixd-list-${id}`}>
        {list.map((i) => <li key={i.key}>{i.node}</li>)}
      </ul>
      {items.length > LIST_PREVIEW && (
        <button type="button" className="ixd-showmore" aria-expanded={open} aria-controls={`ixd-list-${id}`} onClick={() => onToggle(id)}>
          {open ? "Show less" : "Show more"}
        </button>
      )}
    </div>
  );
}
