"use client";

import { useState, useSyncExternalStore } from "react";

/** Copies the page as Markdown, for pasting into an AI assistant or a ticket. */
function CopyPage() {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="docs-copy"
      onClick={async () => {
        const res = await fetch(`${location.pathname.replace(/\/$/, "")}.md`).catch(() => null);
        const text = res?.ok ? await res.text() : (document.querySelector<HTMLElement>(".docs-article")?.innerText ?? "");
        await navigator.clipboard.writeText(`${text}\n\nSource: ${location.href}`).catch(() => undefined);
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

const subscribeNever = () => () => {};

const Out = () => (
  <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden>
    <path d="M5.5 3.5h7v7M12.5 3.5l-9 9" fill="none" stroke="currentColor" strokeWidth="1.3" />
  </svg>
);

/**
 * What a reader can do with the page as a whole: copy it, read its Markdown, or open it in an assistant. The assistant
 * gets a link to the page's Markdown and a request to read it, so it answers from this page and not from memory.
 */
export function PageActions({ markdownUrl: canonical }: { markdownUrl: string }) {
  // Wherever the page is really being read, so an assistant can reach it before the final domain is connected.
  const markdownUrl = useSyncExternalStore(
    subscribeNever,
    () => `${location.origin}${location.pathname.replace(/\/$/, "")}.md`,
    () => canonical,
  );
  const prompt = encodeURIComponent(`Read ${markdownUrl} so I can ask you questions about it.`);
  return (
    <>
      <CopyPage />
      <a className="docs-copy" href={markdownUrl} target="_blank" rel="noreferrer">
        <Out />
        View as Markdown
      </a>
      <a className="docs-copy" href={`https://claude.ai/new?q=${prompt}`} target="_blank" rel="noreferrer">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logos/assistants/claude.png" alt="" width={14} height={14} />
        Ask Claude
      </a>
      <a className="docs-copy" href={`https://chatgpt.com/?q=${prompt}`} target="_blank" rel="noreferrer">
        {/* Black in its file, so it is drawn in the text's color to show in both themes. */}
        <span className="docs-copy__mark" aria-hidden />
        Ask ChatGPT
      </a>
    </>
  );
}
