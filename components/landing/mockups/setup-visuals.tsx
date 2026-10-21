"use client";

import NumberFlow from "@number-flow/react";
import { Check, CircleCheck, GitBranch, Lock, Phone, Plus, Star } from "lucide-react";
import { WargMark } from "@/components/brand/warg-mark";
import { AgentAvatar, Avatar } from "@/components/ui/avatar";
import { labels } from "@/content/landing";
import { cn } from "@/lib/cn";
import { activityCard as act, agentRowsCard, authorityCard as auth, notificationsCard as notes, people, reportCard as rep, ruleCard as rule } from "@/lib/mock/landing";
import { Reveal, Typewriter } from "../motion/primitives";
import { ScriptedPointer } from "../motion/scripted-pointer";
import { useCueTimeline } from "../motion/use-cue-timeline";
import { activityCardCues, agentsCardCues, authority2Cues, notifyCardCues, report2Cues, ruleCard2Cues } from "../scripts";
import { Visual } from "./buy-visuals";

/*
 * The six "Set it up once" cards. Each piece is drawn from the app's own building blocks and laid out exactly as the
 * product shows it (agent rows, the rule writer, approval authority, the report summary, the activity log,
 * notifications), and plays one short, real interaction when it comes into view.
 */

// The cards loop: each rests on its finished state for a moment, then plays again. Paused while off screen.
const T = { threshold: 0.25, loop: true, holdMs: 3000 } as const;
const PIECE = "buy-piece overflow-hidden text-ink";

/* ------------------------------------------------------------------------------------------- Agents */

const ROW_CUES = ["a1", "a2", "a3", "a4"] as const;
const BADGE = "rounded-tiny bg-section px-1.5 py-0.5 text-[11px] text-ink-secondary";

function Spark({ values, draw }: { values: number[]; draw: boolean }) {
  const W = 60;
  const H = 20;
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const pts = values.map((v, i) => `${((i * W) / (values.length - 1)).toFixed(1)},${(H - 3 - ((v - lo) / (hi - lo || 1)) * (H - 6)).toFixed(1)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} className="shrink-0 overflow-visible" aria-hidden>
      <polyline points={pts} pathLength={1} fill="none" stroke="var(--approved-solid)" strokeWidth={1.5} strokeLinejoin="round" strokeLinecap="round" style={{ strokeDasharray: 1, strokeDashoffset: draw ? 0 : 1, transition: draw ? "stroke-dashoffset 900ms cubic-bezier(0.65, 0, 0.35, 1)" : "none" }} />
    </svg>
  );
}

export function AgentsVisual() {
  const { ref, has } = useCueTimeline(agentsCardCues, { trigger: "in-view", ...T });
  return (
    <Visual label={labels.agentsCard} tone="mist" rootRef={ref}>
      <div className={PIECE} style={{ width: "min(380px, calc(100% - 28px))" }}>
        <p className="border-b border-border px-3.5 py-2.5 text-[13px] font-medium">Agents</p>
        <ul>
          {agentRowsCard.map((a, i) => (
            <li key={a.id}>
              <Reveal show={has(ROW_CUES[i]!)} variant="row">
                <div className="flex h-[54px] items-center gap-2.5 overflow-hidden border-b border-border px-3.5 last:border-b-0">
                  <AgentAvatar id={a.id} name={a.name} size={28} />
                  <div className="min-w-0 flex-1">
                    <p className="flex min-w-0 items-center gap-1.5 text-[13px] font-medium">
                      <span className="truncate">{a.name}</span>
                      <span className={cn(BADGE, "shrink-0 whitespace-nowrap")}>{a.vendor}</span>
                    </p>
                    {i === 0 && has("suggest") ? (
                      <p className="result-in truncate text-[11px] leading-4 text-accent">Suggests a $1,000.00 refund limit</p>
                    ) : (
                      <p className="truncate text-[11px] leading-4 text-ink-tertiary">Owner {a.owner}</p>
                    )}
                  </div>
                  <span className="tabular w-9 text-right text-[12px]">{a.autonomy}</span>
                  <span className="max-[480px]:hidden">
                    <Spark values={a.trend} draw={has(ROW_CUES[i]!)} />
                  </span>
                  <span data-pointer-target={i === 1 ? "star" : undefined} className="flex size-6 items-center justify-center rounded-control">
                    <Star className={cn("size-3.5", (i === 0 || (i === 1 && has("star"))) ? "fill-ink text-ink" : "text-ink-tertiary")} aria-hidden />
                  </span>
                </div>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
      <ScriptedPointer rootRef={ref} target={has("pointer.move") ? "star" : null} pressed={has("pointer.click")} leaving={has("pointer.leave")} label={people.maya.first} tone={people.maya.tone} />
    </Visual>
  );
}

/* -------------------------------------------------------------------------------------------- Rules */

const RULE_ROWS = ["r1", "r2", "r3"] as const;

export function RuleVisual() {
  const { ref, has } = useCueTimeline(ruleCard2Cues, { trigger: "in-view", ...T });
  const added = has("added");
  return (
    <Visual label={labels.rule} tone="clay" rootRef={ref}>
      <div className={cn(PIECE, "p-3.5")} style={{ width: "min(380px, calc(100% - 28px))" }}>
        <p className="text-[12px] text-ink-secondary">Write a rule</p>
        <div className={cn("mt-1.5 min-h-[56px] rounded-[8px] border bg-panel px-3 py-2 text-[13px] leading-5", has("type") && !added ? "border-accent" : "border-border-strong")}>
          <Typewriter text={rule.typed} state={has("r1") ? "done" : has("type") ? "typing" : "idle"} />
        </div>
        <ul className="mt-2.5 flex flex-col gap-1.5">
          {rule.rows.map((r, i) => {
            const Icon = r.label === "Then" ? CircleCheck : GitBranch;
            return (
              <li key={r.text}>
                <Reveal show={has(RULE_ROWS[i]!)} variant="row">
                  <p className="flex h-9 items-center gap-2 rounded-[8px] border border-border px-2 text-[13px]">
                    <span className="flex size-5 items-center justify-center rounded-tiny bg-section">
                      <Icon className="size-3 text-ink-secondary" aria-hidden />
                    </span>
                    <span className="text-ink-secondary">{r.label}</span>
                    <span className="truncate">{r.text}</span>
                  </p>
                </Reveal>
              </li>
            );
          })}
        </ul>
        <div className="mt-2.5 flex min-h-8 items-center gap-2.5">
          {added ? (
            <span className="result-in flex items-center gap-1.5 text-[12px] text-approved">
              <Check className="size-3.5" aria-hidden />
              {rule.added}
            </span>
          ) : (
            <>
              <span data-pointer-target="add" className={cn("flex h-8 items-center gap-1.5 rounded-control px-2.5 text-[12px] font-medium", has("r3") ? "bg-primary text-primary-ink data-[pointer-hover=true]:bg-primary-hover" : "bg-section text-ink-tertiary")}>
                <Plus className="size-3.5" aria-hidden />
                {rule.add}
              </span>
              <span className="text-[11px] text-ink-tertiary">{rule.hint}</span>
            </>
          )}
        </div>
      </div>
      <ScriptedPointer rootRef={ref} target={has("pointer.move") ? "add" : null} pressed={has("pointer.click")} leaving={has("pointer.leave")} label={people.priya.first} tone={people.priya.tone} />
    </Visual>
  );
}

/* ---------------------------------------------------------------------------------------- Authority */

export function AuthorityVisual() {
  const { ref, has } = useCueTimeline(authority2Cues, { trigger: "in-view", ...T });
  return (
    <Visual label={labels.authority} tone="petrol" rootRef={ref}>
      <div className={cn(PIECE, "p-3.5")} style={{ width: "min(380px, calc(100% - 28px))" }}>
        <div className="flex items-center gap-2.5">
          <Avatar name={auth.name} size={32} />
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-medium">{auth.name}</p>
            <p className="text-[11px] text-ink-secondary">{auth.role}</p>
          </div>
          <span className="text-[12px] text-ink-secondary">Up to</span>
          <span data-pointer-target="limit" className={cn("tabular flex h-8 w-24 items-center rounded-control border bg-panel px-2.5 text-[13px]", has("pointer.click2") && !has("saved") ? "border-accent" : "border-border-strong")}>
            {has("type") ? <Typewriter text={auth.limitAfter} state={has("saved") ? "done" : "typing"} /> : auth.limitBefore}
          </span>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2">
          {auth.actions.map((a) => {
            const on = a.on || (a.turnsOn && has("tick"));
            return (
              <span key={a.label} data-pointer-target={a.turnsOn ? "discount" : undefined} className="flex items-center gap-2 text-[12px]">
                <span className={cn("status-badge flex size-4 items-center justify-center rounded-[4px] border", on ? "border-ink bg-ink text-ink-inverse" : "border-border-control bg-panel")}>
                  {on && <Check className="size-3" strokeWidth={3} aria-hidden />}
                </span>
                {a.label}
              </span>
            );
          })}
        </div>
        <p className="mt-3 flex h-[42px] items-start gap-1.5 border-t border-border pt-2.5 text-[11px] leading-4 text-ink-tertiary">
          {has("saved") ? <span className="result-in text-approved">Saved. Discounts up to $5,000.00 now route to Maya.</span> : "Anything above someone's authority routes up the chain."}
        </p>
      </div>
      <ScriptedPointer rootRef={ref} target={has("pointer.move2") ? "limit" : has("pointer.move") ? "discount" : null} pressed={has("pointer.click2") || (has("pointer.click") && !has("pointer.move2"))} leaving={has("pointer.leave")} label={people.priya.first} tone={people.priya.tone} />
    </Visual>
  );
}

/* ------------------------------------------------------------------------------------------- Report */

const REP_ROWS = ["r1", "r2", "r3"] as const;

export function ReportVisual() {
  const { ref, has } = useCueTimeline(report2Cues, { trigger: "in-view", ...T });
  const open = has("zero") ? 0 : has("count") ? 3 : rep.open;
  const resolved = has("zero") ? rep.resolved + rep.open : has("count") ? rep.resolved + 4 : rep.resolved;
  return (
    <Visual label={labels.report} tone="sage" rootRef={ref}>
      <div className={cn(PIECE, "p-4")} style={{ width: "min(380px, calc(100% - 28px))" }}>
        <p className="flex items-center gap-2 text-[12px] font-medium">
          <WargMark size={11} /> Fieldstone
        </p>
        <p className="mt-2 text-[16px] font-semibold tracking-[-0.01em]">{rep.title}</p>
        <div className="mt-3 overflow-hidden rounded-[8px] border border-border text-[12px]">
          {rep.rows.map((r, i) => (
            <Reveal key={r.label} show={has(REP_ROWS[i]!)} variant="row">
              <p className="flex justify-between border-b border-border px-3 py-2">
                <span className="text-ink-secondary">{r.label}</span>
                <span className="tabular">{r.value}</span>
              </p>
            </Reveal>
          ))}
          <p className="flex justify-between border-b border-border px-3 py-2">
            <span className="text-ink-secondary">Items open</span>
            <NumberFlow value={open} className={cn("tabular", open ? "text-rejected" : "text-approved")} />
          </p>
          <p className="flex justify-between px-3 py-2">
            <span className="text-ink-secondary">Items resolved</span>
            <NumberFlow value={resolved} className="tabular" />
          </p>
        </div>
        <div className="mt-3 flex min-h-8 items-center justify-between">
          {has("signed") ? (
            <span className="result-in flex items-center gap-1.5 text-[12px] text-approved">
              <Lock className="size-3.5" aria-hidden />
              {rep.signed}
            </span>
          ) : (
            <>
              <span className="text-[11px] text-ink-tertiary">{open ? `${open} items block sign-off` : "Ready to sign"}</span>
              <span data-pointer-target="sign" className={cn("flex h-8 items-center rounded-control px-3 text-[12px] font-medium", open ? "bg-section text-ink-tertiary" : "bg-primary text-primary-ink data-[pointer-hover=true]:bg-primary-hover")}>
                Sign off
              </span>
            </>
          )}
        </div>
      </div>
      <ScriptedPointer rootRef={ref} target={has("pointer.move") ? "sign" : null} pressed={has("pointer.click")} leaving={has("pointer.leave")} label={people.priya.first} tone={people.priya.tone} />
    </Visual>
  );
}

/* ----------------------------------------------------------------------------------------- Activity */

function ActivityRow({ who, what, from, to, meta }: { who: string; what: string; from: string; to: string; meta: string }) {
  return (
    <div className="flex h-[76px] gap-2.5 border-b border-border px-3.5 py-2.5">
      {who === "Warg" ? (
        <span className="flex size-6 shrink-0 items-center justify-center rounded-full border border-border bg-panel">
          <WargMark size={10} />
        </span>
      ) : (
        <Avatar name={who} size={24} />
      )}
      <div className="min-w-0 text-[12px] leading-[18px]">
        <p className="truncate">
          <b className="font-semibold">{who}</b> {what}
        </p>
        <p className="truncate">
          <span className="text-ink-tertiary line-through">{from}</span> <span className="text-ink-secondary">to</span> {to}
        </p>
        <p className="truncate text-[11px] text-ink-tertiary">{meta}</p>
      </div>
    </div>
  );
}

export function ActivityVisual() {
  const { ref, has } = useCueTimeline(activityCardCues, { trigger: "in-view", ...T });
  return (
    <Visual label={labels.activity} tone="stone" rootRef={ref}>
      <div className={PIECE} style={{ width: "min(380px, calc(100% - 28px))" }}>
        <p className="border-b border-border px-3.5 py-2.5 text-[13px] font-medium">Activity</p>
        {/* A fixed window of three rows: the new entry slides in at the top and the oldest slides out below. */}
        <div className="h-[228px] overflow-hidden">
          <div className="transition-transform duration-700 ease-[cubic-bezier(0.65,0,0.35,1)]" style={{ transform: has("arrive") ? "translateY(0)" : "translateY(-76px)" }}>
            <div className={cn("transition-colors duration-700", has("arrive") ? "bg-accent-soft/60" : "")}>
              <ActivityRow {...act.arriving} />
            </div>
            {act.rows.map((r) => (
              <ActivityRow key={r.meta} {...r} />
            ))}
          </div>
        </div>
      </div>
    </Visual>
  );
}

/* ------------------------------------------------------------------------------------ Notifications */

const TONE: Record<string, string> = { accent: "text-accent", rejected: "text-rejected", waiting: "text-waiting", neutral: "text-ink-tertiary" };

function NoteRow({ text, tag, tone, time, read, target }: { text: string; tag: string; tone: string; time: string; read?: boolean; target?: string }) {
  return (
    <div className="flex h-[72px] items-start gap-2.5 border-b border-border px-3.5 py-2.5">
      <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-[6px]", tone === "accent" ? "bg-[var(--cursor-priya)] text-on-solid" : "border border-border bg-section text-ink-secondary")}>
        <Phone className="size-3" aria-hidden />
      </span>
      <div className="min-w-0 flex-1 text-[12px] leading-[18px]">
        <p className={cn("line-clamp-2 transition-colors duration-300", read ? "text-ink-secondary" : "text-ink")}>{text}</p>
        <p className="text-[11px]">
          <span className={TONE[tone]}>{tag}</span> <span className="text-ink-tertiary">· {time}</span>
        </p>
      </div>
      <span className={cn("mt-1.5 size-1.5 shrink-0 rounded-full bg-accent transition-opacity duration-300", read && "opacity-0")} />
      <span data-pointer-target={target} className="flex size-5 shrink-0 items-center justify-center text-ink-tertiary">
        <Check className="size-3.5" aria-hidden />
      </span>
    </div>
  );
}

export function NotifyVisual() {
  const { ref, has } = useCueTimeline(notifyCardCues, { trigger: "in-view", ...T });
  return (
    <Visual label={labels.notify} tone="ink" rootRef={ref}>
      <div className={PIECE} style={{ width: "min(380px, calc(100% - 28px))" }}>
        <p className="flex items-center justify-between border-b border-border px-3.5 py-2.5 text-[13px] font-medium">
          Notifications
          <span className="text-[12px] font-normal text-ink-secondary">
            <NumberFlow value={has("read") ? 3 : has("arrive") ? 4 : 3} /> unread
          </span>
        </p>
        <div className="h-[216px] overflow-hidden">
          <div className="transition-transform duration-700 ease-[cubic-bezier(0.65,0,0.35,1)]" style={{ transform: has("arrive") ? "translateY(0)" : "translateY(-72px)" }}>
            <NoteRow {...notes.arriving} />
            {notes.rows.map((n, i) => (
              <NoteRow key={n.text} {...n} read={n.read || (i === 1 && has("read"))} target={i === 1 ? "read" : undefined} />
            ))}
          </div>
        </div>
      </div>
      <ScriptedPointer rootRef={ref} target={has("pointer.move") ? "read" : null} pressed={has("pointer.click")} leaving={has("pointer.leave")} label={people.marcus.first} tone={people.marcus.tone} />
    </Visual>
  );
}
