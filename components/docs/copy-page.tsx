"use client";

import { useState } from "react";

/** Copies the page's text, for pasting into an AI assistant or a ticket. */
export function CopyPage() {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="docs-copy"
      onClick={async () => {
        const el = document.querySelector(".docs-article");
        if (!el) return;
        await navigator.clipboard.writeText(`${(el as HTMLElement).innerText}\n\nSource: ${location.href}`).catch(() => undefined);
        setDone(true);
        window.setTimeout(() => setDone(false), 1600);
      }}
    >
      <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden>
        <rect x="5" y="5" width="8.5" height="8.5" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.3" />
        <path d="M3 10.5V3.5A1.5 1.5 0 0 1 4.5 2h6" fill="none" stroke="currentColor" strokeWidth="1.3" />
      </svg>
      {done ? "Copied" : "Copy page"}
    </button>
  );
}
