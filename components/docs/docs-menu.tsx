"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

/**
 * The sections list. On a desktop it is the sidebar; on a phone it folds into a bar under the header that names the
 * page you are on, and opens over the page. Navigating closes it.
 */
export function DocsMenu({ label, children }: { label: string; children: React.ReactNode }) {
  const path = usePathname();
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === path;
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
      <div className="dx-sidebar__inner">{children}</div>
    </div>
  );
}
