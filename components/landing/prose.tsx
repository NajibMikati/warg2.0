import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import type { PersonKey } from "@/lib/mock/landing";
import { decisionCases } from "@/content/docs-engineering";
import { Panel, type PanelTone } from "./motion/panel";
import { CodeBlock } from "./code-block";
import { DocsClip } from "./docs-clip";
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
  | { tabs: { label: string; lang?: string; code: string }[] }
  | {
      api: {
        method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
        path?: string;
        desc?: string;
        fields?: { name: string; type: string; required?: boolean; desc: string }[];
        samples?: { label: string; lang?: string; code: string }[];
        response?: string;
      };
    }
  | { note: string; tone?: "info" | "warning" }
  | { table: { head: string[]; rows: string[][] } }
  | { still: string; label: string; tone?: PanelTone }
  | { clip: TourName; label: string }
  | { flow: { caption: string; rows: { title: string; body: string; accent?: boolean }[][] } }
  | { seq: SeqDiagram }
  | { decisionTable: true }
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

export type SeqDiagram = {
  caption: string;
  actors: string[];
  steps: ({ from: number; to: number; label: string; back?: boolean; accent?: boolean } | { self: number; label: string })[];
};

/** A sequence diagram, drawn from data, so it follows the theme and stays sharp. It scrolls sideways on a phone. */
function Sequence({ d }: { d: SeqDiagram }) {
  const W = 760;
  const PAD = 66;
  const ROW = 34;
  const TOP = 46;
  const H = TOP + d.steps.length * ROW + 18;
  const x = (i: number) => PAD + (i * (W - PAD * 2)) / (d.actors.length - 1);
  return (
    <figure className="prose-seq">
      <div className="prose-seq__scroll" tabIndex={0} role="group" aria-label={d.caption}>
        <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label={d.caption}>
          {d.actors.map((a, i) => (
            <g key={a}>
              <line x1={x(i)} x2={x(i)} y1={30} y2={H - 6} className="prose-seq__life" />
              <text x={x(i)} y={18} textAnchor="middle" className="prose-seq__actor">
                {a}
              </text>
            </g>
          ))}
          {d.steps.map((s, n) => {
            const y = TOP + n * ROW + 14;
            if ("self" in s)
              return (
                <g key={n}>
                  <rect x={x(s.self) - 5} y={y - 15} width={10} height={20} rx={2} className="prose-seq__self" />
                  <text x={x(s.self) + 12} y={y - 1} className="prose-seq__label">
                    {s.label}
                  </text>
                </g>
              );
            const dir = s.to > s.from ? 1 : -1;
            const tip = x(s.to) - dir * 2;
            const left = Math.min(x(s.from), x(s.to));
            return (
              <g key={n} data-accent={s.accent || undefined}>
                <text x={left + 8} y={y - 6} className="prose-seq__label">
                  {s.label}
                </text>
                <line x1={x(s.from)} x2={tip} y1={y} y2={y} className="prose-seq__arrow" strokeDasharray={s.back ? "4 3" : undefined} />
                <path d={`M ${tip} ${y} l ${-dir * 7} -4 v 8 z`} className="prose-seq__head" />
              </g>
            );
          })}
        </svg>
      </div>
      <figcaption>{d.caption}</figcaption>
    </figure>
  );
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
  if ("code" in b) return <CodeBlock samples={[{ label: b.title ?? "Code", code: b.code }]} title={b.title} />;
  if ("tabs" in b) return <CodeBlock samples={b.tabs} />;
  if ("api" in b) {
    const a = b.api;
    return (
      <div className="api-section">
        <div className="api-section__text">
          {a.method && (
            <p className="docs-endpoint">
              <span className="docs-method" data-method={a.method}>
                {a.method}
              </span>
              <code>{a.path}</code>
            </p>
          )}
          {a.desc && (
            <p>
              <Inline text={a.desc} />
            </p>
          )}
          {a.fields && a.fields.length > 0 && (
            <>
              <p className="api-section__label">{a.method ? "Parameters" : "Attributes"}</p>
              <dl className="api-fields">
                {a.fields.map((f) => (
                  <div key={f.name} className="api-field">
                    <dt>
                      <code>{f.name}</code>
                      <span className="api-field__type">{f.type}</span>
                      {f.required && <span className="api-field__req">Required</span>}
                    </dt>
                    <dd>
                      <Inline text={f.desc} />
                    </dd>
                  </div>
                ))}
              </dl>
            </>
          )}
        </div>
        <div className="api-section__code">
          {a.samples && <CodeBlock samples={a.samples} />}
          {a.response && <CodeBlock samples={[{ label: a.method ? "Response" : "Example", code: a.response }]} title={a.method ? "Response" : "Example"} />}
        </div>
      </div>
    );
  }
  if ("note" in b)
    return (
      <aside className="prose-note" data-tone={b.tone ?? "info"}>
        <Inline text={b.note} />
      </aside>
    );
  if ("table" in b)
    return (
      // Focusable, so a table wider than the page can be scrolled from the keyboard.
      <div className="prose-table" tabIndex={0} role="region" aria-label={b.table.head.filter(Boolean).join(", ")}>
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
  if ("clip" in b) return <DocsClip tour={b.clip} label={b.label} />;
  if ("still" in b)
    return (
      <figure className="prose-shot">
        <Panel tone={b.tone ?? "stone"} className="prose-shot__panel">
          <div className="prose-shot__frame" data-nosnippet>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/landing/screens/${b.still}-light.webp`} alt={b.label} loading="lazy" decoding="async" className="dark:hidden" {...stillSize(b.still)} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/landing/screens/${b.still}-dark.webp`} alt="" aria-hidden loading="lazy" decoding="async" className="hidden dark:block" {...stillSize(b.still)} />
          </div>
        </Panel>
        <figcaption>{b.label}</figcaption>
      </figure>
    );
  if ("flow" in b)
    return (
      <figure className="prose-flow">
        <div className="prose-flow__rows">
          {b.flow.rows.map((row, i) => (
            <div key={i} className="prose-flow__row" style={{ ["--cols" as string]: row.length }}>
              {row.map((c) => (
                <div key={c.title} className="prose-flow__box" data-accent={c.accent || undefined}>
                  <p className="prose-flow__title">
                    <Inline text={c.title} />
                  </p>
                  <p>
                    <Inline text={c.body} />
                  </p>
                </div>
              ))}
            </div>
          ))}
        </div>
        <figcaption>{b.flow.caption}</figcaption>
      </figure>
    );
  if ("seq" in b) return <Sequence d={b.seq} />;
  if ("decisionTable" in b)
    return renderBlock({ table: { head: ["Case", "Answer", "Why"], rows: decisionCases.map((c) => [c.name, `\`${c.outcome}\``, c.why]) } });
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
          <span className="prose-card__body"><Inline text={c.body} /></span>
        </Link>
      ))}
    </div>
  );
}

/** The headings of a page, for its "On this page" list. */
export const outline = (blocks: Block[]) => blocks.flatMap((b) => ("h2" in b ? [{ id: slugify(b.h2), title: b.h2 }] : "h3" in b ? [{ id: slugify(b.h3), title: b.h3, sub: true }] : []));

/** A still's true size, so its space is held before it loads and the page never jumps under the reader. */
function stillSize(still: string) {
  return /^(hero|p-|w-|tpl-)/.test(still) ? { width: 2400, height: 1241 } : { width: 1536, height: 1216 };
}
