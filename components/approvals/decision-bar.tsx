"use client";

import { CornerDownLeft, SkipForward, X } from "lucide-react";
import { useEffect, useRef } from "react";
import { Button, IconButton, Tooltip } from "@/components/ui";
import { cn } from "@/lib/cn";

export type ReasonMode = { kind: "approve" | "reject" | "ask"; text: string } | null;

/**
 * Floating pill bar centered 24px above the canvas bottom (Unify 48).
 * Approve or Reject turns the bar into a reason row that rises 8px from inside it.
 */
export function DecisionBar({
  label,
  mode,
  armed,
  onModeChange,
  onStart,
  onSkip,
  onChange,
  onConfirm,
  held,
}: {
  held?: boolean;
  label: string;
  mode: ReasonMode;
  armed: boolean;
  onModeChange: (m: ReasonMode) => void;
  onStart: (kind: "approve" | "reject" | "ask") => void;
  onSkip: () => void;
  onChange: () => void;
  onConfirm: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (mode) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [mode?.kind]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div data-decision-bar className="pointer-events-none absolute inset-x-0 bottom-6 z-10 flex justify-center px-6 max-md:fixed max-md:bottom-0 max-md:px-0">
      <div
        role="toolbar"
        data-tour="decide"
        aria-label={`Decide on ${label}`}
        className="pointer-events-auto flex min-w-0 max-w-full items-center gap-1 rounded-full border border-border bg-panel p-1 shadow-bar max-md:w-full max-md:justify-between max-md:rounded-none max-md:border-x-0 max-md:border-b-0 max-md:px-3 max-md:py-2.5 max-md:shadow-none"
      >
        {mode ? (
          <form
            className="motion-reason flex min-w-0 items-center gap-1 max-md:w-full"
            onSubmit={(e) => {
              e.preventDefault();
              if (armed && mode.text.trim()) onConfirm();
            }}
          >
            <span
              className={cn(
                "ml-1 flex h-9 shrink-0 items-center rounded-full px-3 text-body font-medium",
                mode.kind === "approve" ? "bg-approved-tint text-approved" : mode.kind === "ask" ? "bg-accent-soft text-accent" : "bg-rejected-tint text-rejected",
              )}
            >
              {mode.kind === "approve" ? "Approve" : mode.kind === "ask" ? "Ask agent" : "Reject"}
            </span>
            <label className="sr-only" htmlFor="decision-reason">
              Reason
            </label>
            <input
              ref={inputRef}
              id="decision-reason"
              value={mode.text}
              onChange={(e) => onModeChange({ ...mode, text: e.target.value })}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  e.preventDefault();
                  e.stopPropagation();
                  onModeChange(null);
                }
              }}
              placeholder={mode.kind === "ask" ? "What should the agent check?" : "Why? Every decision needs a reason."}
              className="h-9 w-90 min-w-0 shrink rounded-full border max-md:w-auto max-md:flex-1 border-border-strong bg-panel px-4 text-body text-ink outline-none placeholder:text-ink-tertiary focus-visible:border-accent"
            />
            <Button
              type="submit"
              variant={mode.kind === "reject" ? "danger" : "primary"}
              shape="pill"
              size="top"
              disabled={!mode.text.trim()}
              shortcut={<CornerDownLeft className="size-3" aria-label="Enter" />}
            >
              {mode.kind === "ask" ? "Send" : "Confirm"}
            </Button>
            <IconButton label="Cancel" shape="pill" size="lg" onClick={() => onModeChange(null)}>
              <X />
            </IconButton>
          </form>
        ) : (
          <>
            <Tooltip content="Skip for now" shortcut="S">
              <IconButton label="Skip for now" variant="outline" shape="pill" size="lg" onClick={onSkip} aria-keyshortcuts="S">
                <SkipForward />
              </IconButton>
            </Tooltip>
            <Button variant="outline" shape="pill" size="top" shortcut="Q" aria-keyshortcuts="Q" onClick={() => onStart("ask")}>
              Ask
            </Button>
            <Button variant="outline" shape="pill" size="top" shortcut="R" aria-keyshortcuts="R" onClick={() => onStart("reject")}>
              Reject
            </Button>
            <Button variant="outline" shape="pill" size="top" shortcut="E" aria-keyshortcuts="E" onClick={onChange} disabled={held}>
              Change
            </Button>
            <Button variant="primary" shape="pill" size="top" shortcut="A" aria-keyshortcuts="A" onClick={() => onStart("approve")} disabled={held}>
              {held ? "Held" : "Approve"}
            </Button>
          </>
        )}
      </div>
      <span className="sr-only" aria-live="polite">
        {mode ? (mode.kind === "ask" ? "Ask the agent. Type a question, then press Enter." : `${mode.kind === "approve" ? "Approve" : "Reject"}. Type a reason, then press Enter.`) : ""}
      </span>
    </div>
  );
}
