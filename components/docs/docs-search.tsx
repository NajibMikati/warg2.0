"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

export type SearchItem = { href: string; title: string; group: string; tab: string };

/** Search every docs page by title, group or tab. Opens with ⌘K or Ctrl K. */
export function DocsSearch({ items }: { items: SearchItem[] }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [i, setI] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const show = () => {
    setQ("");
    setI(0);
    setOpen(true);
    requestAnimationFrame(() => input.current?.focus());
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setQ("");
        setI(0);
        setOpen((o) => !o);
        requestAnimationFrame(() => input.current?.focus());
      }
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const results = useMemo(() => {
    const t = q.trim().toLowerCase();
    return (t ? items.filter((x) => `${x.title} ${x.group} ${x.tab}`.toLowerCase().includes(t)) : items).slice(0, 12);
  }, [q, items]);
  const go = (href: string) => {
    setOpen(false);
    router.push(href);
  };
  return (
    <>
      <button type="button" className="docs-search-btn" onClick={show} aria-label="Search the docs">
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden>
          <circle cx="7" cy="7" r="4.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <path d="M10.5 10.5L14 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
        <span>Search docs</span>
        <kbd>⌘K</kbd>
      </button>
      {open && (
        <div className="docs-search" role="dialog" aria-modal="true" aria-label="Search the docs" onMouseDown={(e) => e.target === e.currentTarget && setOpen(false)}>
          <div className="docs-search__panel">
            <input
              ref={input}
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setI(0);
              }}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  setI((n) => Math.min(n + 1, results.length - 1));
                }
                if (e.key === "ArrowUp") {
                  e.preventDefault();
                  setI((n) => Math.max(n - 1, 0));
                }
                if (e.key === "Enter" && results[i]) go(results[i].href);
              }}
              placeholder="Search docs"
              className="docs-search__input"
              aria-label="Search"
            />
            <ul className="docs-search__list" role="listbox">
              {results.map((r, n) => (
                <li key={r.href} role="option" aria-selected={n === i}>
                  <button type="button" className="docs-search__item" data-on={n === i || undefined} onMouseEnter={() => setI(n)} onClick={() => go(r.href)}>
                    <span>{r.title}</span>
                    <span className="docs-search__where">
                      {r.tab}, {r.group}
                    </span>
                  </button>
                </li>
              ))}
              {results.length === 0 && <li className="docs-search__empty">Nothing matches “{q}”.</li>}
            </ul>
          </div>
        </div>
      )}
    </>
  );
}
