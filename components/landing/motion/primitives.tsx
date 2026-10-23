"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import { TYPE_LEAD_MS, TYPE_MS_PER_CHAR } from "./timing";
import { FIT_NOW } from "./fit-script";
import { useFit, useServerHtml } from "./use-fit";

/* ---------------------------------------------------------------------------------------------- */
/* 4.1 Step line: running (present tense, shimmer, spinner) to done (past tense, check, duration). */
/* ---------------------------------------------------------------------------------------------- */

export type StepState = "pending" | "running" | "done";

export function StepLine({
  state,
  running,
  verb,
  object,
  detail,
  duration,
  tone = "default",
}: {
  state: StepState;
  /** Full running label, a present participle: "Checking refund policy". */
  running: string;
  /** Done verb, past tense, shown in ink: "Checked". */
  verb: string;
  /** Done object, shown in secondary (or danger): "refund policy". */
  object: string;
  /** Optional result after a middle dot: "Over the $150 auto-approve limit". */
  detail?: string;
  /** Optional duration chip: "0.3s". */
  duration?: string;
  tone?: "default" | "danger";
}) {
  // Pending steps still occupy their line so nothing below moves when they start.
  const style: CSSProperties = { visibility: state === "pending" ? "hidden" : "visible" };

  return (
    <div className="flex items-center gap-2 text-[12px] leading-[18px]" style={style}>
      <span className="flex size-[14px] shrink-0 items-center justify-center text-ink-tertiary">
        {state === "done" ? <CheckGlyph /> : <RingGlyph spinning={state === "running"} />}
      </span>
      {state === "done" ? (
        <span className="min-w-0 truncate">
          <span className="text-ink">{verb}</span>{" "}
          <span className={tone === "danger" ? "text-rejected" : "text-ink-secondary"}>{object}</span>
          {detail ? <span className="text-ink-secondary"> · {detail}</span> : null}
          {duration ? <span className="ml-1.5 font-mono text-[11px] text-ink-tertiary">{duration}</span> : null}
        </span>
      ) : (
        <span className={state === "running" ? "shimmer truncate" : "truncate"}>{running}</span>
      )}
    </div>
  );
}

function RingGlyph({ spinning }: { spinning: boolean }) {
  return (
    <svg viewBox="0 0 16 16" width={14} height={14} className={spinning ? "spin-running" : undefined} aria-hidden>
      <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeOpacity={0.25} strokeWidth={1.5} />
      <path d="M8 2a6 6 0 0 1 6 6" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" />
    </svg>
  );
}

function CheckGlyph() {
  return (
    <svg viewBox="0 0 16 16" width={14} height={14} aria-hidden>
      <circle cx="8" cy="8" r="6.25" fill="none" stroke="currentColor" strokeWidth={1.25} />
      <path d="m5.4 8.2 1.8 1.8 3.4-3.6" fill="none" stroke="currentColor" strokeWidth={1.25} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Derive a step's state from two cues. */
export function stepState(started: boolean, finished: boolean): StepState {
  if (finished) return "done";
  if (started) return "running";
  return "pending";
}

/* ---------------------------------------------------------------------------------------------- */
/* 4.3 / 4.4 Reveal. Always rendered so space is reserved. Put .reveal-late on the primary button. */
/* ---------------------------------------------------------------------------------------------- */

export function Reveal({
  show,
  variant = "group",
  delayMs = 0,
  className,
  children,
}: {
  show: boolean;
  variant?: "group" | "row" | "row-x" | "fade" | "result";
  delayMs?: number;
  className?: string;
  children: ReactNode;
}) {
  const variantClass = variant === "group" ? "" : ` reveal--${variant}`;
  return (
    <div
      className={`reveal${variantClass}${className ? ` ${className}` : ""}`}
      data-shown={show ? "true" : "false"}
      style={delayMs ? ({ "--reveal-delay": `${delayMs}ms` } as CSSProperties) : undefined}
    >
      {children}
    </div>
  );
}

/* ---------------------------------------------------------------------------------------------- */
/* 4.7 Typewriter: 44ms per character, caret solid while typing and blinking while idle.          */
/* ---------------------------------------------------------------------------------------------- */

export function Typewriter({ text, state }: { text: string; state: "idle" | "typing" | "done" }) {
  const [typed, setTyped] = useState(0);
  const raf = useRef(0);

  useEffect(() => {
    if (state !== "typing") return;
    const t0 = performance.now() + TYPE_LEAD_MS;
    const step = () => {
      const n = Math.max(0, Math.min(text.length, Math.floor((performance.now() - t0) / TYPE_MS_PER_CHAR)));
      setTyped(n);
      if (n < text.length) raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf.current);
  }, [state, text]);

  const count = state === "done" ? text.length : state === "idle" ? 0 : typed;
  const typing = state === "typing" && count < text.length;
  // The finished text sits underneath, invisible, so the box is its final size from the first letter and never
  // grows as lines wrap.
  return (
    <span className="inline-grid">
      <span aria-hidden className="invisible col-start-1 row-start-1">
        {text}
      </span>
      <span className="col-start-1 row-start-1">
        {text.slice(0, count)}
        {state !== "done" ? <span className="type-caret" data-idle={typing ? "false" : "true"} /> : null}
      </span>
    </span>
  );
}

/* ---------------------------------------------------------------------------------------------- */
/* Mockup frame: fixed-size, decorative, inert, labelled. Every mockup root uses this.            */
/* ---------------------------------------------------------------------------------------------- */

export function MockupFrame({
  label,
  rootRef,
  width,
  height,
  focus,
  children,
}: {
  label: string;
  rootRef: RefObject<HTMLDivElement | null>;
  width: number;
  height: number;
  /** Under 900px the frame keeps this size and slides so this point (its focus area's top left) shows. */
  focus?: { x: number; y: number };
  children: ReactNode;
}) {
  const shift = focus ? ({ "--mx": `${-focus.x}px`, "--my": `${-focus.y}px` } as CSSProperties) : undefined;
  const frame = useRef<HTMLDivElement>(null);
  useFit(frame, width, height, true, true);
  const serverHtml = useServerHtml();
  return (
    <>
      <div ref={frame} role="img" aria-label={label} className="mockup-anchor" data-nosnippet data-fit="crop" data-fit-w={width} data-fit-h={height} suppressHydrationWarning style={{ width, height, ...shift }}>
        <div ref={rootRef} className="mockup-live relative size-full select-none" aria-hidden>
          {children}
        </div>
      </div>
      {/* Sized before the first paint, like the live windows. */}
      {serverHtml && <script dangerouslySetInnerHTML={{ __html: FIT_NOW }} />}
    </>
  );
}

/**
 * Makes a control in a mockup something the visitor can press, like the real product. Mouse and touch only:
 * the mockup is described to assistive tech by its label, so its controls stay out of the tab order.
 */
export function live(onPress: () => void) {
  return { "data-live": "", role: "button", tabIndex: -1, onClick: onPress } as const;
}

/* ---------------------------------------------------------------------------------------------- */
/* App window chrome: neutral dots, centered title, 12px radius.                                  */
/* ---------------------------------------------------------------------------------------------- */

export function AppWindow({
  title,
  dark = false,
  className,
  style,
  children,
}: {
  title: string;
  dark?: boolean;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  return (
    <div
      className={`absolute overflow-hidden rounded-[12px] border border-border bg-panel ${className ?? ""}`}
      style={{ boxShadow: dark ? "var(--window-shadow-dark)" : "var(--window-shadow-light)", ...style }}
    >
      <div className="relative flex h-8 items-center border-b border-border bg-section px-3">
        <span className="flex gap-1.5" aria-hidden>
          <i className="size-2.5 rounded-full bg-border-strong" />
          <i className="size-2.5 rounded-full bg-border-strong" />
          <i className="size-2.5 rounded-full bg-border-strong" />
        </span>
        <span className="absolute inset-x-0 text-center text-[12px] text-ink-secondary">{title}</span>
      </div>
      <div className="relative h-[calc(100%-2rem)]">{children}</div>
    </div>
  );
}
