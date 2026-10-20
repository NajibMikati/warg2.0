import { Zap } from "lucide-react";
import { BrandLogo } from "@/components/brand/brand-logo";
import { WargMark } from "@/components/brand/warg-mark";
import { Avatar } from "@/components/ui/avatar";
import { flexible } from "@/content/landing";
import { authorityRows, hubSystems, policyFile, slashCommands } from "@/lib/mock/landing";

/* Small, still product pieces, each sitting in its card's tile the way Cursor's "Powerful, yet flexible" cards do. */

function Authority() {
  return (
    <div className="flex-tile__piece flex-tile__piece--inset">
      <p className="px-3 pb-1 pt-2.5 text-[12px] text-ink-tertiary">Approval authority</p>
      <ul>
        {authorityRows.map((r) => (
          <li key={r.name} className="flex items-center gap-2.5 border-t border-border px-3 py-2 text-[13px]">
            <Avatar name={r.name} size={20} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-ink">{r.name}</span>
              <span className="block truncate text-[11px] text-ink-tertiary">{r.role}</span>
            </span>
            <span className="tabular shrink-0 text-[12px] text-ink-secondary">{r.limit}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Hub() {
  return (
    <div className="absolute inset-0">
      {hubSystems.map((name, i) => {
        const a = (i / hubSystems.length) * Math.PI * 2 - Math.PI / 2;
        return (
          <span key={name} className="absolute opacity-75 grayscale" style={{ left: `calc(50% + ${Math.cos(a) * 34}% - 16px)`, top: `calc(50% + ${Math.sin(a) * 34}% - 16px)` }}>
            <BrandLogo name={name} size={32} />
          </span>
        );
      })}
      <span className="absolute left-1/2 top-1/2 flex size-18 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-[18px] border border-border bg-panel" style={{ boxShadow: "var(--window-shadow-light)" }}>
        <WargMark size={26} />
      </span>
    </div>
  );
}

function PolicyFile() {
  return (
    <div className="flex-tile__piece flex-tile__piece--corner">
      <div className="flex border-b border-border">
        <span className="border-r border-border bg-panel px-3 py-2 text-[12px] text-ink">{policyFile.name}</span>
      </div>
      <pre className="overflow-hidden px-4 py-3 font-mono text-[11.5px] leading-[19px] text-ink-secondary">{policyFile.lines.join("\n")}</pre>
    </div>
  );
}

function Slash() {
  return (
    <div className="flex-tile__piece flex-tile__piece--inset">
      <div className="m-2 rounded-[8px] border border-border bg-section px-2.5 py-2 text-[13px]">
        <span className="rounded-[4px] bg-selected px-1.5 py-0.5">/warg</span> <span className="type-caret" data-idle="true" />
      </div>
      <ul className="px-1.5 pb-2">
        {slashCommands.map((c) => (
          <li key={c} className="flex items-center gap-2 rounded-[6px] px-2 py-1.5 text-[13px] text-ink">
            <Zap className="size-3.5 text-ink-tertiary" aria-hidden />
            {c}
          </li>
        ))}
      </ul>
    </div>
  );
}

const PIECES: Record<string, () => React.ReactNode> = { authority: Authority, connect: Hub, policy: PolicyFile, slash: Slash };

export function Flexible() {
  return (
    <section className="landing-section landing-container" aria-labelledby="flexible-title">
      <h2 id="flexible-title" className="type-feature text-ink">
        {flexible.title}
      </h2>
      <p className="type-feature text-ink-secondary">{flexible.line}</p>
      <div className="flex-grid">
        {flexible.cards.map((c) => {
          const Piece = PIECES[c.id]!;
          return (
            <article key={c.id} className="flex-card">
              <h3 className="text-[17px] text-ink">{c.title}</h3>
              <p className="mt-1 text-[16px] leading-6 text-ink-secondary">{c.line}</p>
              <div className="flex-tile" aria-hidden>
                <Piece />
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
