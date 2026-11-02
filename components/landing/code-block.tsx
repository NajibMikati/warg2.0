"use client";

import { Fragment, useState, type ReactNode } from "react";

export type CodeSample = { label: string; lang?: string; code: string };

const KEYWORDS = /\b(import|from|const|let|await|async|return|if|else|new|export|function|def|true|false|null|None|True|False)\b/;

/** A small, dependency-free highlighter: comments, strings, numbers, keywords, JSON keys and HTTP verbs. */
function highlight(code: string): ReactNode {
  const re = /((?<![:\w"])\/\/[^\n]*|(?<=^|\s)#[^\n!]*(?=\n|$)|"(?:[^"\\]|\\.)*"(?=\s*:)|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`|\b\d[\d_.]*\b|\b(?:import|from|const|let|await|async|return|if|else|new|export|function|def|true|false|null|None|True|False)\b|\b(?:GET|POST|PATCH|DELETE)\b|(?<=-)[A-Za-z]\b)/g;
  const out: ReactNode[] = [];
  let last = 0;
  let k = 0;
  for (const m of code.matchAll(re)) {
    const t = m[0];
    const i = m.index ?? 0;
    if (i > last) out.push(code.slice(last, i));
    const cls = t.startsWith("//") || (t.startsWith("#") && !t.startsWith("#!")) ? "c" : /^"/.test(t) && /^\s*:/.test(code.slice(i + t.length)) ? "k" : /^["'`]/.test(t) ? "s" : /^\d/.test(t) ? "n" : /^(GET|POST|PATCH|DELETE)$/.test(t) ? "m" : KEYWORDS.test(t) ? "w" : "f";
    out.push(
      <span key={k++} className={`hl-${cls}`}>
        {t}
      </span>,
    );
    last = i + t.length;
  }
  if (last < code.length) out.push(code.slice(last));
  return out.map((x, n) => <Fragment key={n}>{x}</Fragment>);
}

/** Code with a title or language tabs, syntax colors and a copy button. */
export function CodeBlock({ samples, title }: { samples: CodeSample[]; title?: string }) {
  const [on, setOn] = useState(0);
  const [copied, setCopied] = useState(false);
  const cur = samples[on] ?? samples[0]!;
  return (
    <figure className="code">
      <div className="code__bar">
        {samples.length > 1 ? (
          <div className="code__tabs" role="tablist">
            {samples.map((s, i) => (
              <button key={s.label} type="button" role="tab" aria-selected={i === on} className="code__tab" data-on={i === on || undefined} onClick={() => setOn(i)}>
                {s.label}
              </button>
            ))}
          </div>
        ) : (
          <span className="code__title">{title ?? cur.label}</span>
        )}
        <button
          type="button"
          className="code__copy"
          aria-label="Copy code"
          onClick={async () => {
            await navigator.clipboard.writeText(cur.code).catch(() => undefined);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1400);
          }}
        >
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="code__body" tabIndex={0}>
        <code>{highlight(cur.code)}</code>
      </pre>
    </figure>
  );
}
