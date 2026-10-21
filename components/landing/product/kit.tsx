import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { LiveWindow } from "../live-window";
import { Panel, type PanelTone } from "../motion/panel";
import type { TourName } from "../tours";

/** A section's heading, as on cursor.com: the title, then a grey line that finishes the thought. */
export function SectionHead({ id, title, sub, className }: { id: string; title: string; sub?: string; className?: string }) {
  return (
    <div className={cn("pp-head", className)}>
      <h2 id={id} className="type-feature text-ink">
        {title}
      </h2>
      {sub && <p className="type-feature text-ink-secondary">{sub}</p>}
    </div>
  );
}

export function Section({ id, title, sub, children, className }: { id: string; title: string; sub?: string; children: ReactNode; className?: string }) {
  return (
    <section className={cn("landing-section landing-container", className)} aria-labelledby={id}>
      <SectionHead id={id} title={title} sub={sub} />
      <div className="pp-body">{children}</div>
    </section>
  );
}

/** A card on the page, holding text and, below it, a piece of the product. */
export function Tile({ title, line, children, className }: { title?: string; line?: string; children?: ReactNode; className?: string }) {
  return (
    <article className={cn("pp-tile", className)}>
      {(title || line) && (
        <div className="pp-tile__text">
          {title && <h3 className="text-[17px] text-ink">{title}</h3>}
          {line && <p className="mt-1 text-[16px] leading-6 text-ink-secondary">{line}</p>}
        </div>
      )}
      {children}
    </article>
  );
}

/** A row of large numbers with their labels. */
export function Figures({ items, note }: { items: { value: string; label: string }[]; note?: string }) {
  return (
    <div>
      <dl className="pp-figures">
        {items.map((f) => (
          <div key={f.label}>
            <dt className="sr-only">{f.label}</dt>
            <dd className="pp-figures__value tabular">{f.value}</dd>
            <dd className="pp-figures__label">{f.label}</dd>
          </div>
        ))}
      </dl>
      {note && <p className="mt-4 text-[14px] text-ink-tertiary">{note}</p>}
    </div>
  );
}

/** A vendor's own mark in ink (public/logos/mono, from logo.dev); names without a mark are set as text. */
const MARKS: Record<string, [w: number, h: number]> = {
  decagon: [92, 20],
  sierra: [76, 24],
  intercom: [96, 16],
  zendesk: [46, 33],
  salesforce: [81, 18],
  ada: [64, 18],
  kustomer: [92, 16],
  gorgias: [84, 22],
  stripe: [60, 25],
  shopify: [72, 21],
  slack: [77, 20],
};
export function VendorMark({ id, name }: { id: string; name: string }) {
  const m = MARKS[id];
  if (!m) return <span className="text-[17px] font-medium tracking-[-0.01em] text-ink">{name}</span>;
  return <span role="img" aria-label={name} className="integration-mark" style={{ "--w": `${m[0]}px`, "--h": `${m[1]}px`, "--src": `url(/logos/mono/${id}.png)`, color: "var(--ink)" } as React.CSSProperties} />;
}

const DARK_TONES = new Set<PanelTone>(["petrol", "ink", "sage", "clay"]);

/**
 * The real app, live, on its painted panel, playing one short story with the pointer. No camera: the whole screen
 * stays in view, so a dialog opens where the visitor can see it and nothing is cut at the panel's edge.
 */
export function Shot({ src, tour, poster, tone, label, focus }: { src: string; tour: TourName; poster?: string; tone: PanelTone; label: string; focus?: { x: number; y: number } }) {
  return (
    <Panel tone={tone} className="pp-live">
      <LiveWindow src={src} tour={tour} poster={poster} person="priya" label={label} focus={focus ?? { x: 90, y: 40 }} camera={false} dark={DARK_TONES.has(tone)} />
    </Panel>
  );
}
