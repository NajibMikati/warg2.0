"use client";

import { ArrowRight, CheckCircle2, CircleCheck, GitBranch, Lock, Zap } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { labels } from "@/content/landing";
import { cn } from "@/lib/cn";
import { authorityRequest, authorityRows, POLICY_RULE, reportLines, ruleSteps, SLASH_TYPED, slashCommands, slashResult } from "@/lib/mock/landing";
import { Reveal, Typewriter } from "../motion/primitives";
import { useCueTimeline } from "../motion/use-cue-timeline";
import { authorityCardCues, reportCardCues, ruleCardCues, slashCardCues } from "../scripts";
import { Visual } from "./buy-visuals";

const STEP_CUES = ["s1", "s2", "s3"] as const;
const STEP_ICON = { If: GitBranch, And: GitBranch, Then: CircleCheck } as const;

/** Rules in plain English: the sentence is typed, and its three steps appear under it. */
export function RuleVisual() {
  const { ref, has } = useCueTimeline(ruleCardCues, { trigger: "in-view", threshold: 0.25 });
  return (
    <Visual label={labels.rule} tone="clay" rootRef={ref}>
      <div className="buy-piece p-4">
        <p className="text-[12px] text-ink-tertiary">Write a rule</p>
        <div className="mt-1.5 min-h-[58px] rounded-[8px] border border-accent bg-panel px-3 py-2 text-[13px] leading-5 text-ink">
          <Typewriter text={POLICY_RULE} state={has("s1") ? "done" : has("type") ? "typing" : "idle"} />
        </div>
        <ul className="mt-3 flex flex-col gap-1.5">
          {ruleSteps.map((st, i) => {
            const Icon = STEP_ICON[st.label as keyof typeof STEP_ICON];
            return (
              <li key={st.text}>
                <Reveal show={has(STEP_CUES[i]!)} variant="row">
                  <p className="flex h-9 items-center gap-2 rounded-[8px] border border-border px-2.5 text-[13px]">
                    <Icon className="size-3.5 shrink-0 text-ink-secondary" aria-hidden />
                    <span className="text-ink-secondary">{st.label}</span>
                    <span className="truncate text-ink">{st.text}</span>
                  </p>
                </Reveal>
              </li>
            );
          })}
        </ul>
      </div>
    </Visual>
  );
}

const LINE_CUES = ["r1", "r2", "r3", "r4"] as const;

/** Month-end, already written: the report assembles line by line, then the controller signs it. */
export function ReportVisual() {
  const { ref, has } = useCueTimeline(reportCardCues, { trigger: "in-view", threshold: 0.25 });
  return (
    <Visual label={labels.report} tone="sage" rootRef={ref}>
      <div className="buy-piece p-4">
        <div className="flex items-center justify-between">
          <p className="text-[14px] font-medium text-ink">October 2026</p>
          <span className={cn("status-badge rounded-full px-2 py-0.5 text-[11px]", has("signed") ? "bg-approved-tint text-approved" : has("ready") ? "bg-waiting-tint text-waiting" : "bg-section text-ink-secondary")}>
            {has("signed") ? "Signed" : has("ready") ? "Ready to sign" : <span className="shimmer">Assembling</span>}
          </span>
        </div>
        <ul className="mt-3">
          {reportLines.map((l, i) => (
            <li key={l.label}>
              <Reveal show={has(LINE_CUES[i]!)} variant="row">
                <p className="border-t border-border py-2 text-[13px]">
                  <span className="block text-[11px] text-ink-tertiary">{l.label}</span>
                  <span className="text-ink">{l.text}</span>
                </p>
              </Reveal>
            </li>
          ))}
        </ul>
        <div className="mt-1 flex min-h-9 items-center gap-2 border-t border-border pt-2.5 text-[12px]">
          {has("signed") ? (
            <span className="result-in flex items-center gap-1.5 text-ink">
              <Lock className="size-3.5 text-approved" aria-hidden />
              Signed by Leah Novak, Controller
            </span>
          ) : (
            <span className="text-ink-tertiary">Reviewed by</span>
          )}
        </div>
      </div>
    </Visual>
  );
}

const PEOPLE_CUES = ["p1", "p2", "p3", "p4"] as const;

/** Approval authority: who can approve how much, and a large refund routed to the one person who can. */
export function AuthorityVisual() {
  const { ref, has } = useCueTimeline(authorityCardCues, { trigger: "in-view", threshold: 0.25 });
  return (
    <Visual label={labels.authority} tone="petrol" rootRef={ref}>
      <div className="buy-piece overflow-hidden">
        <Reveal show={has("req")} variant="result">
          <div className="flex items-center gap-2 border-b border-border bg-section px-3.5 py-2.5 text-[12px]">
            <span className="min-w-0 flex-1 truncate text-ink">{authorityRequest.text}</span>
            <ArrowRight className="size-3.5 shrink-0 text-ink-tertiary" aria-hidden />
          </div>
        </Reveal>
        <ul>
          {authorityRows.map((r, i) => {
            const to = has("route") && r.name === authorityRequest.to;
            return (
              <li key={r.name}>
                <Reveal show={has(PEOPLE_CUES[i]!)} variant="row">
                  <div className={cn("status-badge flex items-center gap-2.5 border-b border-border px-3.5 py-2.5 text-[13px] last:border-b-0", to && "bg-accent-soft")}>
                    <Avatar name={r.name} size={20} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-ink">{r.name}</span>
                      <span className="block truncate text-[11px] text-ink-tertiary">{r.role}</span>
                    </span>
                    {to ? (
                      <span className="result-in shrink-0 text-[12px] font-medium text-accent">Sent here</span>
                    ) : (
                      <span className="tabular shrink-0 text-[12px] text-ink-secondary">{r.limit}</span>
                    )}
                  </div>
                </Reveal>
              </li>
            );
          })}
        </ul>
      </div>
    </Visual>
  );
}

/** Commands in Slack: a command is typed, the list narrows to it, and Warg confirms. */
export function SlashVisual() {
  const { ref, has } = useCueTimeline(slashCardCues, { trigger: "in-view", threshold: 0.25 });
  const typing = has("type") && !has("pick");
  const shown = has("type") ? slashCommands.filter((c) => c.startsWith(SLASH_TYPED.slice(0, 7)) || c.includes("pause")) : slashCommands;
  return (
    <Visual label={labels.slash} tone="mist" rootRef={ref}>
      <div className="buy-piece overflow-hidden">
        <div className="m-2.5 rounded-[8px] border border-border bg-section px-3 py-2 text-[13px] text-ink">
          <Typewriter text={SLASH_TYPED} state={has("pick") ? "done" : typing ? "typing" : "idle"} />
        </div>
        {has("done") ? (
          <div className="result-in mx-2.5 mb-3 flex gap-2 rounded-[8px] border border-approved-border bg-approved-tint p-3 text-[13px] text-ink">
            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-approved" aria-hidden />
            {slashResult}
          </div>
        ) : (
          <ul className="px-1.5 pb-2">
            {(has("pick") ? shown.filter((c) => c.includes("pause")) : shown).map((c) => (
              <li key={c} className={cn("flex items-center gap-2 rounded-[6px] px-2 py-1.5 text-[13px] text-ink", has("pick") && "bg-selected")}>
                <Zap className="size-3.5 text-ink-tertiary" aria-hidden />
                {c}
              </li>
            ))}
          </ul>
        )}
      </div>
    </Visual>
  );
}
