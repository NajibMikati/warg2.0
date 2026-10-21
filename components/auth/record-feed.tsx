"use client";

import NumberFlow from "@number-flow/react";
import { Ban, CheckCircle2, Repeat2, UserRound } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { WargMark } from "@/components/brand/warg-mark";
import { AgentAvatar } from "@/components/ui/avatar";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/cn";
import { recordCopy, recordStream, type RecordOutcome } from "@/lib/mock/landing";

const OUTCOME: Record<RecordOutcome, { icon: typeof CheckCircle2; className: string }> = {
  approved: { icon: CheckCircle2, className: "text-approved" },
  person: { icon: UserRound, className: "text-waiting" },
  safer: { icon: Repeat2, className: "text-accent" },
  blocked: { icon: Ban, className: "text-rejected" },
};

const ROW_H = 64;
const ROWS = 6;
const EVERY_MS = 2600;
const CHECK_MS = 1100;

type Totals = { actions: number; automaticShare: number; exceptions: number; hours: number; month: string };

/**
 * The sign-up panel. One promise and its proof: agent actions arrive on the record, Warg checks each one, and it
 * resolves to an outcome, while a counter keeps the number decided during this visit. Below, last month's real
 * totals from the product's data. One quiet motion, no slides or controls; paused while the tab is hidden; still
 * under reduced motion.
 */
export function RecordFeed({ totals }: { totals: Totals }) {
  const [tick, setTick] = useState(0);
  const [checked, setChecked] = useState(true);
  const [decided, setDecided] = useState(0);
  const list = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let t: number | undefined;
    let c: number | undefined;
    const step = () => {
      if (document.hidden) {
        t = window.setTimeout(step, EVERY_MS);
        return;
      }
      setTick((n) => n + 1);
      setChecked(false);
      c = window.setTimeout(() => {
        setChecked(true);
        setDecided((n) => n + 1);
      }, CHECK_MS);
      t = window.setTimeout(step, EVERY_MS);
    };
    t = window.setTimeout(step, 1200);
    return () => {
      window.clearTimeout(t);
      window.clearTimeout(c);
    };
  }, []);

  // The newest action is at the top; the list slides down by one row each time a new one arrives.
  useEffect(() => {
    const el = list.current;
    if (!el || tick === 0) return;
    el.animate([{ transform: `translateY(${-ROW_H}px)` }, { transform: "translateY(0)" }], { duration: 520, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
  }, [tick]);

  const rows = Array.from({ length: ROWS + 1 }, (_, i) => recordStream[(((tick - i) % recordStream.length) + recordStream.length) % recordStream.length]!);

  return (
    <section className="relative isolate flex h-full flex-col overflow-hidden rounded-dialog bg-slide-approvals px-12 pb-10 pt-12 text-on-slide-light max-xl:px-10">
      <div aria-hidden className="grain pointer-events-none absolute inset-0 -z-10" />
      {/* The light version of the mark, on the dark panel in both themes. */}
      <span data-theme="dark" className="inline-flex">
        <WargMark size={26} />
      </span>
      <h2 className="mt-8 max-w-120 text-auth font-semibold max-xl:text-greeting">{recordCopy.headline}</h2>

      <div className="mt-auto">
        <div className="flex items-baseline justify-between pb-3 text-small">
          <span className="opacity-80">{recordCopy.live}</span>
          <span className="opacity-80">
            {recordCopy.whileYou} <NumberFlow value={decided} className="tabular font-medium opacity-100" />
          </span>
        </div>
        <div data-theme="light" className="overflow-hidden rounded-card border border-border bg-panel text-ink shadow-dialog" style={{ height: ROW_H * ROWS }}>
          <div ref={list}>
            {rows.map((r, i) => {
              const o = OUTCOME[r.outcome];
              const pending = i === 0 && !checked;
              return (
                <div key={`${tick - i}`} className="flex items-center gap-3 border-b border-border px-4" style={{ height: ROW_H }}>
                  <AgentAvatar id={r.agentId} name={r.agent} size={28} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-body">{r.text}</p>
                    <p className="truncate text-small text-ink-secondary">{r.agent}</p>
                  </div>
                  <span className={cn("flex shrink-0 items-center gap-1.5 text-small", pending ? "text-ink-secondary" : o.className)}>
                    {pending ? <Spinner label={recordCopy.checking} className="size-3.5" /> : <o.icon className="size-3.5" aria-hidden />}
                    {pending ? recordCopy.checking : r.detail}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
        <dl className="mt-6 grid grid-cols-4 gap-4 text-small">
          {[
            [totals.actions.toLocaleString("en-US"), "agent actions"],
            [`${Math.round(totals.automaticShare * 100)}%`, "decided by policy"],
            [String(totals.exceptions), "mistakes caught"],
            [String(totals.hours), "hours saved"],
          ].map(([v, l]) => (
            <div key={l}>
              <dt className="sr-only">{l}</dt>
              <dd className="text-title font-semibold">{v}</dd>
              <dd className="opacity-75">{l}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-2 text-label opacity-60">{totals.month}, Fieldstone</p>
      </div>
    </section>
  );
}
