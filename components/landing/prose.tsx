import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import type { PersonKey } from "@/lib/mock/landing";
import { Panel, type PanelTone } from "./motion/panel";
import { Shot } from "./product/kit";
import type { TourName } from "./tours";

/**
 * Long-form pages (docs, blog posts, changelog entries) are written as blocks, so every page shares one type scale,
 * one rhythm and the product's real screens. Text supports `code`, **bold** and [links](/path).
 */
export type Block =
  | { p: string }
  | { h2: string }
  | { h3: string }
  | { list: string[] }
  | { steps: { title: string; body: string }[] }
  | { code: string; title?: string }
  | { note: string; tone?: "info" | "warning" }
  | { table: { head: string[]; rows: string[][] } }
  | { still: string; label: string; tone?: PanelTone }
  | { live: { src: string; tour: TourName; poster: string; label: string; tone: PanelTone; person: PersonKey } }
  | { cards: { title: string; body: string; href: string }[] };

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** Inline marks: `code`, **bold** and [text](href). */
export function Inline({ text }: { text: string }) {
  const parts: ReactNode[] = [];
  const re = /(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    const t = m[0];
    if (t.startsWith("`")) parts.push(<code key={k++}>{t.slice(1, -1)}</code>);
    else if (t.startsWith("**")) parts.push(<strong key={k++}>{t.slice(2, -2)}</strong>);
    else {
      const [, label, href] = /\[([^\]]+)\]\(([^)]+)\)/.exec(t)!;
      parts.push(
        <Link key={k++} href={href!}>
          {label}
        </Link>,
      );
    }
    last = m.index + t.length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return <>{parts}</>;
}

export function Prose({ blocks }: { blocks: Block[] }) {
  return (
    <div className="prose-doc">
      {blocks.map((b, i) => (
        <Fragment key={i}>{renderBlock(b)}</Fragment>
      ))}
    </div>
  );
}

function renderBlock(b: Block): ReactNode {
  if ("p" in b)
    return (
      <p>
        <Inline text={b.p} />
      </p>
    );
  if ("h2" in b) return <h2 id={slugify(b.h2)}>{b.h2}</h2>;
  if ("h3" in b) return <h3 id={slugify(b.h3)}>{b.h3}</h3>;
  if ("list" in b)
    return (
      <ul>
        {b.list.map((x) => (
          <li key={x}>
            <Inline text={x} />
          </li>
        ))}
      </ul>
    );
  if ("steps" in b)
    return (
      <ol className="prose-steps">
        {b.steps.map((s, n) => (
          <li key={s.title}>
            <span className="prose-steps__n tabular">{n + 1}</span>
            <div>
              <p className="prose-steps__title">{s.title}</p>
              <p>
                <Inline text={s.body} />
              </p>
            </div>
          </li>
        ))}
      </ol>
    );
  if ("code" in b)
    return (
      <figure className="prose-code">
        {b.title && <figcaption>{b.title}</figcaption>}
        <pre>
          <code>{b.code}</code>
        </pre>
      </figure>
    );
  if ("note" in b)
    return (
      <aside className="prose-note" data-tone={b.tone ?? "info"}>
        <Inline text={b.note} />
      </aside>
    );
  if ("table" in b)
    return (
      <div className="prose-table">
        <table>
          <thead>
            <tr>
              {b.table.head.map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {b.table.rows.map((r) => (
              <tr key={r.join("|")}>
                {r.map((c, j) => (
                  <td key={j}>
                    <Inline text={c} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  if ("still" in b)
    return (
      <figure className="prose-shot">
        <Panel tone={b.tone ?? "stone"} className="prose-shot__panel">
          <div className="prose-shot__frame" data-nosnippet>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/landing/screens/${b.still}-light.webp`} alt={b.label} loading="lazy" decoding="async" className="dark:hidden" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/landing/screens/${b.still}-dark.webp`} alt="" aria-hidden loading="lazy" decoding="async" className="hidden dark:block" />
          </div>
        </Panel>
        <figcaption>{b.label}</figcaption>
      </figure>
    );
  if ("live" in b)
    return (
      <figure className="prose-live">
        <Shot wide src={b.live.src} tour={b.live.tour} poster={b.live.poster} tone={b.live.tone} label={b.live.label} person={b.live.person} />
        <figcaption>{b.live.label}</figcaption>
      </figure>
    );
  return (
    <div className="prose-cards">
      {b.cards.map((c) => (
        <Link key={c.href} href={c.href} className="prose-card">
          <span className="prose-card__title">{c.title}</span>
          <span className="prose-card__body">{c.body}</span>
        </Link>
      ))}
    </div>
  );
}

/** The h2 headings of a page, for its "On this page" list. */
export const outline = (blocks: Block[]) => blocks.flatMap((b) => ("h2" in b ? [{ id: slugify(b.h2), title: b.h2 }] : []));
