"use client";

import { ChevronRight, CircleCheck, Eye } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { BrandLogo } from "@/components/brand/brand-logo";
import { labels } from "@/content/landing";
import { cn } from "@/lib/cn";
import {
  agentSources,
  CODE_CARD_BADGE,
  CODE_CARD_RESULT,
  CODE_CARD_TEXT,
  people,
  shadowSetup as ss,
  wizardSteps,
} from "@/lib/mock/landing";
import { Panel } from "../motion/panel";
import {
  live,
  Reveal,
  StepLine,
  stepState,
  Typewriter,
} from "../motion/primitives";
import { ScriptedPointer } from "../motion/scripted-pointer";
import { useCueTimeline } from "../motion/use-cue-timeline";
import { useReducedMotion } from "../motion/use-reduced-motion";
import { codeCardCues, readOnlyCardCues, VENDOR_CYCLE_MS } from "../scripts";

/** A small app window that sits on its card's painted panel, bleeding off the bottom like the feature windows. */
function MiniWindow({
  title,
  className,
  children,
}: {
  title: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "absolute left-6 right-6 top-8 overflow-hidden rounded-[10px] border border-border bg-panel text-ink",
        className,
      )}
      style={{ boxShadow: "var(--window-shadow-light)" }}
    >
      <div className="relative flex h-7 items-center border-b border-border bg-section px-2.5">
        <span className="flex gap-1" aria-hidden>
          <i className="size-2 rounded-full bg-border-strong" />
          <i className="size-2 rounded-full bg-border-strong" />
          <i className="size-2 rounded-full bg-border-strong" />
        </span>
        <span className="absolute inset-x-0 text-center text-label text-ink-secondary">
          {title}
        </span>
      </div>
      {children}
    </div>
  );
}

function Visual({
  label,
  tone,
  rootRef,
  children,
}: {
  label: string;
  tone: "stone" | "mist" | "ink";
  rootRef: React.RefObject<HTMLDivElement | null>;
  children: React.ReactNode;
}) {
  return (
    <div role="img" aria-label={label} className="absolute inset-0">
      <Panel tone={tone} className="size-full">
        <div
          ref={rootRef}
          aria-hidden
          className="mockup-live relative size-full select-none"
        >
          {children}
        </div>
      </Panel>
    </div>
  );
}

const CONNECT = ["c1", "c2", "c3"] as const;
const CLICKS = ["click1", "click2", "click3"] as const;
const who = people.priya;

/**
 * Start in shadow, built from the app's Integrations screen: Priya connects three sources one by one, then Warg
 * replays the last 90 days without acting and shows what it would have decided.
 */
export function ReadOnlyVisual() {
  const { ref, has, act, visitor } = useCueTimeline(readOnlyCardCues, {
    trigger: "in-view",
  });
  const target = visitor
    ? null
    : has("move3")
      ? "c3"
      : has("move2")
        ? "c2"
        : has("move1")
          ? "c1"
          : null;
  const pressed =
    (has("click1") && !has("move2")) ||
    (has("click2") && !has("move3")) ||
    (has("click3") && !has("pointer.leave"));
  return (
    <Visual label={labels.readOnly} tone="stone" rootRef={ref}>
      <MiniWindow title="Warg" className="bottom-0">
        <div className="px-4 pb-2.5 pt-3">
          <p className="text-small font-semibold text-ink">{ss.title}</p>
          <p className="text-label text-ink-secondary">{ss.line}</p>
        </div>
        <ul className="flex flex-col gap-1.5 px-3">
          {ss.rows.map((row, i) => {
            const on = has(CONNECT[i]!);
            return (
              <li
                key={row.name}
                className="flex items-center gap-3 rounded-card border border-border px-3 py-2"
              >
                <BrandLogo name={row.name} size={24} />
                <div className="min-w-0 flex-1">
                  <p className="text-small font-medium text-ink">{row.name}</p>
                  <p className="truncate text-label text-ink-secondary">
                    {row.line}
                  </p>
                </div>
                {on ? (
                  <span className="result-in flex shrink-0 items-center gap-1.5 text-label text-approved">
                    <span
                      aria-hidden
                      className="size-1.5 rounded-full bg-approved-solid"
                    />
                    Connected
                    <ChevronRight
                      className="size-3.5 text-ink-tertiary"
                      aria-hidden
                    />
                  </span>
                ) : (
                  <span
                    data-pointer-target={CONNECT[i]}
                    {...live(() => act(CLICKS[i]!))}
                    className="shrink-0 rounded-control border border-border-strong bg-panel px-2.5 py-1 text-label text-ink data-[pointer-hover=true]:bg-section"
                  >
                    Connect
                  </span>
                )}
              </li>
            );
          })}
        </ul>
        <div className="mx-3 mt-2.5 rounded-card border border-border bg-section p-2.5">
          <p className="flex items-center gap-1.5 text-label text-ink-secondary">
            <Eye className="size-3.5" aria-hidden />
            Shadow mode
          </p>
          <div className="mt-1.5">
            <StepLine
              state={stepState(has("run"), has("run.done"))}
              running={ss.running}
              verb={ss.verb}
              object={ss.object}
              duration="1.4s"
            />
          </div>
          <Reveal show={has("results")} variant="result" className="mt-2.5">
            <div className="grid grid-cols-3 gap-2 border-t border-border pt-2.5">
              {ss.results.map((x) => (
                <div key={x.label}>
                  <p className="tabular text-body font-medium text-ink">
                    {x.value}
                  </p>
                  <p className="text-label text-ink-tertiary">{x.label}</p>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </MiniWindow>
      <ScriptedPointer
        rootRef={ref}
        target={target}
        pressed={pressed}
        leaving={has("pointer.leave")}
        label={who.first}
        tone={who.tone}
      />
    </Visual>
  );
}

/**
 * Works with every vendor, built from the app's Connect agent wizard: the first step, Choose source. The selection
 * moves to the next source every two seconds while the card is on screen.
 */
export function VendorsVisual() {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const [i, setI] = useState(0);
  // Once the visitor picks a source themselves, the picker stops moving on its own.
  const [picked, setPicked] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || reduced || picked) return;
    let visible = false;
    let t: number | undefined;
    const tick = () => {
      window.clearTimeout(t);
      if (!visible || document.hidden) return;
      t = window.setTimeout(() => {
        setI((n) => (n + 1) % agentSources.length);
        tick();
      }, VENDOR_CYCLE_MS);
    };
    const io = new IntersectionObserver(
      ([e]) => {
        visible = !!e && e.intersectionRatio >= 0.4;
        tick();
      },
      { threshold: [0, 0.4] },
    );
    io.observe(el.closest("[data-cue-trigger]") ?? el);
    document.addEventListener("visibilitychange", tick);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", tick);
      window.clearTimeout(t);
    };
  }, [reduced, picked]);

  return (
    <Visual label={labels.vendors} tone="mist" rootRef={ref}>
      <MiniWindow title="Connect agent" className="bottom-0">
        <div className="grid h-full grid-cols-[118px_1fr]">
          <ol className="flex flex-col gap-0.5 border-r border-border bg-section p-2">
            {wizardSteps.map((step, n) => (
              <li
                key={step}
                className={cn(
                  "flex items-center gap-1.5 rounded-control px-1.5 py-1.5 text-label",
                  n === 0 ? "bg-selected text-ink" : "text-ink-secondary",
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    "size-2.5 shrink-0 rounded-full border",
                    n === 0 ? "border-ink" : "border-border-strong",
                  )}
                />
                <span className="truncate">{step}</span>
              </li>
            ))}
          </ol>
          <div className="p-2.5">
            <p className="text-label font-medium text-ink">
              Where does this agent run?
            </p>
            <p className="mb-2 text-label text-ink-tertiary">
              Warg works the same way for every vendor.
            </p>
            <ul className="flex flex-col gap-1.5">
              {agentSources.map((src, n) => {
                const on = n === i;
                return (
                  <li
                    key={src.name}
                    {...live(() => {
                      setPicked(true);
                      setI(n);
                    })}
                    className={cn(
                      "flex items-center gap-2.5 rounded-card border px-2.5 py-2 transition-colors duration-150",
                      on ? "border-ink bg-panel" : "border-border",
                    )}
                  >
                    <BrandLogo name={src.name} size={20} />
                    <div className="min-w-0 flex-1">
                      <p className="text-label font-medium text-ink">
                        {src.name}
                      </p>
                      <p className="truncate text-[11px] leading-4 text-ink-secondary">
                        {src.line}
                      </p>
                    </div>
                    <span
                      aria-hidden
                      className={cn(
                        "flex size-3.5 shrink-0 items-center justify-center rounded-full border",
                        on ? "border-ink" : "border-border-strong",
                      )}
                    >
                      {on && <span className="size-1.5 rounded-full bg-ink" />}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </MiniWindow>
    </Visual>
  );
}

const RESULTS = ["result1", "result2", "result3"] as const;

/** One call from your code: the check is typed into the agent's code, Warg answers, and the action is held. */
export function CodeVisual() {
  const { ref, has } = useCueTimeline(codeCardCues, { trigger: "in-view" });
  return (
    <Visual label={labels.code} tone="ink" rootRef={ref}>
      <MiniWindow title="returns-agent / agent.ts" className="bottom-0">
        <div className="font-mono text-label leading-6">
          <div className="grid grid-cols-[28px_1fr] px-2 pt-3">
            {[
              <span key="l1">
                <span className="text-accent">import</span> {"{ warg }"}{" "}
                <span className="text-accent">from</span>{" "}
                <span className="text-approved">&quot;@warg/sdk&quot;</span>;
              </span>,
              <span key="l2"> </span>,
              <span key="l3">
                <span className="text-accent">async function</span>{" "}
                refund(action) {"{"}
              </span>,
              <span key="l4" className="pl-4">
                <Typewriter
                  text={CODE_CARD_TEXT}
                  state={
                    has("result1") ? "done" : has("type") ? "typing" : "idle"
                  }
                />
              </span>,
              <span key="l5" className="pl-4 text-ink-tertiary">
                {'if (d.outcome !== "approve") return d;'}
              </span>,
              <span key="l6">{"}"}</span>,
            ].map((line, n) => (
              <div key={n} className="contents">
                <span className="select-none pr-2 text-right text-ink-tertiary">
                  {n + 1}
                </span>
                <span className="truncate text-ink">{line}</span>
              </div>
            ))}
          </div>
          <div className="mt-3 border-t border-border bg-section px-4 py-3">
            <p className="text-ink-tertiary">Response</p>
            {CODE_CARD_RESULT.map((l, n) => (
              <p
                key={l}
                className="stream-line whitespace-pre text-ink-secondary"
                data-shown={has(RESULTS[n]!) ? "true" : "false"}
              >
                {l}
              </p>
            ))}
            <Reveal show={has("badge")} variant="result" className="mt-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-waiting-tint px-2.5 py-1 font-sans text-label text-waiting">
                <CircleCheck className="size-3" aria-hidden />
                {CODE_CARD_BADGE}
              </span>
            </Reveal>
          </div>
        </div>
      </MiniWindow>
    </Visual>
  );
}
