"use client";

import NumberFlow from "@number-flow/react";
import { CircleCheck, GitBranch, ShieldCheck, Zap } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { labels } from "@/content/landing";
import { cn } from "@/lib/cn";
import { formatCount, formatMoney } from "@/lib/format";
import { people, POLICY_RULE, policyFeature as f } from "@/lib/mock/landing";
import { parseRule } from "@/lib/rule-parser";
import { Camera } from "../motion/camera";
import { AppWindow, live, MockupFrame, Reveal, Typewriter } from "../motion/primitives";
import { ScriptedPointer } from "../motion/scripted-pointer";
import { useCueTimeline } from "../motion/use-cue-timeline";
import { policyCues } from "../scripts";
import { FEATURE_FRAME, windowPlace, type Side } from "./frame";

const who = people.priya;
type Mix = { automatic: number; people: number; total: number };

/** The typed rule, read by the same parser the policy editor uses, in the editor's own words. */
function parsedSteps() {
  const r = parseRule(POLICY_RULE);
  const cond = r.conditions.map((c) => (c.field === "amount" ? `amount is over ${formatMoney(Number(c.value))}` : c.field === "customer_tenure_years" ? `customer is under ${c.value} year` : `${c.field} ${c.value}`));
  return [
    { label: "If", text: cond[0] ?? "" },
    { label: "And", text: cond[1] ?? "" },
    { label: "Then", text: `Send to ${r.outcome?.target ?? "Support leads"}` },
  ];
}

const ICON = { When: Zap, If: GitBranch, And: GitBranch, Then: CircleCheck } as const;

/**
 * Feature 6, Rules in plain English. Priya types a rule as a sentence; Warg turns it into steps, replays the last
 * 30 days through it, and the forecast moves before anything is published. Then she publishes version 5.
 */
export function PoliciesMockup({ side, before, after }: { side: Side; before: Mix; after: Mix }) {
  const { ref, has, act, visitor } = useCueTimeline(policyCues, { trigger: "in-view" });
  const zoomed = !visitor && has("camera.in") && !has("camera.out");
  const added = parsedSteps();
  const addedCues = ["step1", "step2", "step3"] as const;
  const mix = has("forecast") ? after : before;
  const published = has("published");
  const delta = after.people - before.people;

  return (
    <MockupFrame rootRef={ref} {...FEATURE_FRAME} focus={{ x: 60, y: 60 }} label={labels.policies}>
      <Camera focus={zoomed ? "forecast" : null} scale={1.22}>
        <AppWindow title="Warg" style={windowPlace(side)}>
          <div className="flex h-12 items-center gap-2.5 border-b border-border px-5">
            <ShieldCheck className="size-4 text-ink-secondary" aria-hidden />
            <span className="text-heading font-medium text-ink">{f.name}</span>
            <span className="h-4 w-px bg-border" aria-hidden />
            <span className="text-heading text-ink-secondary">
              Version <NumberFlow value={published ? f.nextVersion : f.version} />
            </span>
            {published && (
              <Badge tone="approved" className="result-in result-sweep ml-auto">
                {f.published}
              </Badge>
            )}
          </div>
          <div className="border-b border-border px-5 py-4 pr-12">
            <p className="text-label text-ink-tertiary">Write a rule</p>
            <div data-pointer-target="input" {...live(() => act("pointer.click"))} className={cn("mt-2 flex h-10 items-center rounded-control border px-3 text-body", has("pointer.click") && !has("parse") ? "border-accent" : "border-border-strong")}>
              {has("type") ? (
                <Typewriter text={POLICY_RULE} state={has("parse") ? "done" : "typing"} />
              ) : (
                <span className="text-ink-tertiary">Refunds over an amount go to a team</span>
              )}
            </div>
          </div>
          <div className="grid h-[calc(100%-9.5rem)] grid-cols-[1fr_300px]">
            <div className="dot-grid flex flex-col items-center gap-0 overflow-hidden bg-section px-5 py-5">
              {[{ label: "When", text: f.base[0]!.text }, { label: "If", text: f.base[1]!.text }, { label: "Then", text: f.base[2]!.text.replace(/^./, (ch) => ch.toUpperCase()) }, ...added].map((s, i) => {
                const isNew = i >= 3;
                const Icon = ICON[s.label as keyof typeof ICON];
                const step = (
                  <div className="flex flex-col items-center">
                    {i > 0 && <span aria-hidden className="h-3 w-px bg-border-strong" />}
                    <div className={cn("flex h-10 items-center gap-2.5 border bg-panel px-3 text-small", s.label === "Then" ? "rounded-full pr-4" : "w-80 rounded-card", isNew ? "border-accent-border" : "border-border")}>
                      <Icon className="size-3.5 shrink-0 text-ink-secondary" aria-hidden />
                      <span>
                        {s.label !== "Then" && <span className="text-ink-secondary">{s.label} </span>}
                        {s.text}
                      </span>
                    </div>
                  </div>
                );
                return isNew ? (
                  <Reveal key={`${s.label}${i}`} show={has(addedCues[i - 3]!)} variant="row">
                    {step}
                  </Reveal>
                ) : (
                  <div key={`${s.label}${i}`}>{step}</div>
                );
              })}
            </div>
            <div data-camera-target="forecast" className="flex flex-col gap-4 border-l border-border p-5 pr-10">
              <p className="text-small text-ink">{f.forecastTitle}</p>
              <div className="relative h-2 overflow-hidden rounded-full bg-waiting-solid">
                <span className="absolute inset-0 origin-left bg-approved-solid" style={{ transform: `scaleX(${mix.automatic / (mix.total || 1)})`, transition: "transform 700ms cubic-bezier(0.77, 0, 0.175, 1)" }} />
              </div>
              <div className="flex flex-col gap-2 text-small">
                <p className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-ink-secondary">
                    <span aria-hidden className="size-2 rounded-full bg-approved-solid" />
                    Decided by policy
                  </span>
                  <NumberFlow value={mix.automatic} className="tabular font-medium" />
                </p>
                <p className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-ink-secondary">
                    <span aria-hidden className="size-2 rounded-full bg-waiting-solid" />
                    Sent to a person
                  </span>
                  <NumberFlow value={mix.people} className="tabular font-medium" />
                </p>
              </div>
              <Reveal show={has("forecast")} variant="fade">
                <p className="text-small text-waiting">
                  {formatCount(delta)} more {delta === 1 ? "refund goes" : "refunds go"} to Support leads
                </p>
              </Reveal>
              <div className="mt-2">
                {!published && (
                  <span data-pointer-target="publish" {...(has("forecast") ? live(() => act("pointer.click2")) : {})} className={cn("flex h-9 items-center justify-center rounded-control text-small font-medium", has("forecast") ? "bg-primary text-primary-ink data-[pointer-hover=true]:bg-primary-hover" : "bg-section text-ink-tertiary")}>
                    {f.publish}
                  </span>
                )}
              </div>
            </div>
          </div>
        </AppWindow>
        <ScriptedPointer
          rootRef={ref}
          target={visitor ? null : has("pointer.move2") ? "publish" : has("pointer.move") ? "input" : null}
          pressed={has("pointer.click2") || (has("pointer.click") && !has("pointer.move2"))}
          leaving={has("pointer.leave")}
          label={who.first}
          tone={who.tone}
        />
      </Camera>
    </MockupFrame>
  );
}
