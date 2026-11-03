"use client";

import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef } from "react";

const key = (path: string) => `warg-docs-y:${path}`;

// Each page mounts this anew, so what it needs to remember across pages lives out here.
let returning = false;
let loaded = false;
if (typeof window !== "undefined") {
  window.addEventListener("popstate", () => {
    returning = true;
  });
}

/**
 * The article's own scroller on a desktop (docs.css, .dx-scroll). The browser restores only the window's position, so
 * this does the rest: a new page starts at its top, and back, forward or a reload returns to where the reader was.
 */
export function DocsScroll({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    const restore = returning || (!loaded && (nav?.type === "reload" || nav?.type === "back_forward"));
    returning = false;
    loaded = true;
    if (restore) {
      try {
        el.scrollTop = Number(sessionStorage.getItem(key(path))) || 0;
      } catch {}
    } else if (!location.hash) el.scrollTop = 0;
  }, [path]);
  return (
    <div
      ref={box}
      className="dx-scroll"
      onScroll={(e) => {
        try {
          sessionStorage.setItem(key(path), String(e.currentTarget.scrollTop));
        } catch {}
      }}
    >
      {children}
    </div>
  );
}
