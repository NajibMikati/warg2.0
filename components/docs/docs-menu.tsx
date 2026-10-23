"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";

/** On a phone, the section list opens over the page from a Menu button, and closes on navigation. */
export function DocsMenu({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  // Open for one path only: navigating to another page closes it.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === path;
  const setOpen = (f: (o: boolean) => boolean) => setOpenOn(f(open) ? path : null);
  return (
    <>
      <button type="button" className="docs-menu-btn" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {open ? "Close" : "Menu"}
      </button>
      <div className="docs-sidebar" data-open={open || undefined}>
        {children}
      </div>
    </>
  );
}
