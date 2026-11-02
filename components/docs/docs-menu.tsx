"use client";

import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

const SCROLL_KEY = "warg-docs-side";

/**
 * The sections list. On a desktop it is the sidebar; on a phone it folds into a bar under the header that names the
 * page you are on, and opens over the page. Navigating closes it.
 */
export function DocsMenu({ label, children }: { label: string; children: React.ReactNode }) {
  const path = usePathname();
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === path;
  const list = useRef<HTMLDivElement>(null);
  // Each page draws the list anew, so it goes back to where the reader left it, and scrolls only if the page's own
  // link would be out of view. The list never jumps on its own.
  useLayoutEffect(() => {
    const el = list.current;
    if (!el) return;
    try {
      el.scrollTop = Number(sessionStorage.getItem(SCROLL_KEY)) || 0;
    } catch {}
    const on = el.querySelector<HTMLElement>('[aria-current="page"]');
    if (on) {
      const a = on.getBoundingClientRect();
      const b = el.getBoundingClientRect();
      if (b.height && (a.top < b.top || a.bottom > b.bottom)) el.scrollTop += a.top - b.top - b.height / 2;
    }
  }, [path, open]);
  // While the list is open the page under it holds still, so a swipe always scrolls the list.
  useEffect(() => {
    if (!open) return;
    const html = document.documentElement;
    const before = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = before;
    };
  }, [open]);
  return (
    <div className="dx-sidebar" data-open={open || undefined}>
      <button type="button" className="dx-menu-btn" aria-expanded={open} onClick={() => setOpenOn(open ? null : path)}>
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden>
          <path d={open ? "M4 4l8 8M12 4l-8 8" : "M2.5 4.5h11M2.5 8h11M2.5 11.5h11"} stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
        <span>{label}</span>
      </button>
      <div
        ref={list}
        className="dx-sidebar__inner"
        onScroll={(e) => {
          try {
            sessionStorage.setItem(SCROLL_KEY, String(e.currentTarget.scrollTop));
          } catch {}
        }}
      >
        {children}
      </div>
    </div>
  );
}
