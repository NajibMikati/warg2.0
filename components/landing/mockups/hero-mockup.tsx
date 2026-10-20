"use client";

import NumberFlow from "@number-flow/react";
import { Ban, CheckCircle2, ChevronsUpDown, Clock, FileCheck2, History, ScrollText, Users, Bot } from "lucide-react";
import { WargMark } from "@/components/brand/warg-mark";
import { AgentAvatar, Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { labels } from "@/content/landing";
import { cn } from "@/lib/cn";
import { formatMoney } from "@/lib/format";
import { heroDecision, heroQueue, heroQueueCount, heroScenarios, heroSidebar, people, reviewer, workspace } from "@/lib/mock/landing";
import { Camera } from "../motion/camera";
import { AppWindow, live, MockupFrame, Reveal, StepLine, stepState } from "../motion/primitives";
import { ScriptedPointer } from "../motion/scripted-pointer";
import { useCueTimeline } from "../motion/use-cue-timeline";
import { heroCues, heroScenario } from "../scripts";

type HeroId = (typeof heroCues)[number]["id"];

const AGENT_IDS: Record<string, string> = { "Support agent": "agt_support", "Phone agent": "agt_phone", "Chat agent": "agt_chat", "Returns agent": "agt_returns" };
const NAV_ICONS = [Clock, History, Users, Bot, FileCheck2, ScrollText];

const rowTitle = (kind: string, amount?: number) => (amount != null ? `${kind} ${formatMoney(amount)}` : kind);

/**
 * The hero: the real app shell reviewing three agent actions in a loop. A person approves a refund, Warg approves a
 * store credit on its own, and Warg blocks a refund that was already paid. Views swap in one frame between scenarios.
 */
export function HeroMockup() {
  const { ref, has, act, visitor } = useCueTimeline(heroCues, { trigger: "in-view", loop: true, holdMs: 2500 });
  const at = (id: HeroId) => has(id);
  const s = heroScenario(at);
  const sc = heroScenarios.find((x) => x.id === s)!;
  const p = `${s}.` as "a." | "b." | "c.";
  const arrived = at(`${p}arrive` as HeroId);
  const count = heroQueueCount + (s === "a" && arrived && !at("a.approved") ? 1 : 0);

  // Each check runs, then finishes as the next one starts (same frame).
  const checkState = (i: number) => {
    const done = at(`${p}check${i + 1}.done` as HeroId);
    const started = i === 0 ? at(`${p}check1.run` as HeroId) : at(`${p}check${i}.done` as HeroId);
    return stepState(started, done);
  };

  const zoom = s === "a" ? at("a.camera.in") && !at("a.camera.out") : s === "c" ? at("c.camera.in") && !at("c.camera.out") : false;
  const status = s === "a" ? (at("a.approved") ? "approved" : "waiting") : s === "b" ? (at("b.decision") ? "approved" : "checking") : at("c.decision") ? "blocked" : "checking";

  return (
    <MockupFrame rootRef={ref} width={1300} height={720} focus={{ x: 600, y: 40 }} label={labels.hero}>
      <Camera focus={zoom && !visitor ? (s === "a" ? "decision" : "found") : null} scale={1.12}>
        <AppWindow title="Warg" dark style={{ left: 110, top: 64, width: 1080, height: 680 }}>
          <div className="grid h-full grid-cols-[200px_360px_1fr] text-ink">
            {/* Sidebar */}
            <aside className="flex flex-col border-r border-border bg-app px-2.5 py-3">
              <div className="flex h-8 items-center gap-2 rounded-control px-2 text-small font-medium">
                <WargMark size={16} />
                {workspace}
                <ChevronsUpDown className="ml-auto size-3.5 text-ink-tertiary" aria-hidden />
              </div>
              <div className="mt-1 flex h-8 items-center gap-2 px-2 text-small text-ink-secondary">
                <Avatar name={reviewer.name} size={20} />
                {reviewer.name}
              </div>
              <ul className="mt-3 flex flex-col gap-0.5">
                {heroSidebar.map((n, i) => {
                  const Icon = NAV_ICONS[i]!;
                  return (
                    <li key={n.label} className={cn("flex h-8 items-center gap-2.5 rounded-control px-2 text-small", i === 0 ? "bg-selected text-ink" : "text-ink-secondary")}>
                      <Icon className="size-4" aria-hidden />
                      {n.label}
                      {n.count != null && <NumberFlow value={count} className="tabular ml-auto text-label text-ink-secondary" />}
                    </li>
                  );
                })}
              </ul>

            </aside>

            {/* Queue */}
            <section className="flex min-h-0 flex-col border-r border-border">
              <div className="flex h-12 shrink-0 items-center gap-2 border-b border-border px-4">
                <span className="text-heading font-medium">Approvals</span>
                <span className="text-heading text-ink-secondary">
                  <NumberFlow value={count} className="tabular" /> waiting
                </span>
              </div>
              <ul className="min-h-0 flex-1 overflow-hidden p-2">
                <li>
                  <Reveal show={arrived} variant="row">
                    <div className="flex items-center gap-3 rounded-card bg-selected px-3 py-2.5">
                      <AgentAvatar id={AGENT_IDS[sc.agent]!} name={sc.agent} size={28} />
                      <div className="min-w-0 flex-1">
                        <p className="flex items-baseline justify-between gap-2 text-small">
                          <span className="truncate text-ink">{rowTitle(sc.kind, sc.amount)}</span>
                          {status === "approved" && <CheckCircle2 className="size-3.5 shrink-0 text-approved" aria-hidden />}
                          {status === "blocked" && <Ban className="size-3.5 shrink-0 text-rejected" aria-hidden />}
                        </p>
                        <p className="truncate text-label text-ink-secondary">
                          {sc.customer} · {sc.agent}
                        </p>
                      </div>
                    </div>
                  </Reveal>
                </li>
                {heroQueue.map((q) => (
                  <li key={q.customer} className="flex items-center gap-3 rounded-card px-3 py-2.5">
                    <AgentAvatar id={AGENT_IDS[q.agent]!} name={q.agent} size={28} />
                    <div className="min-w-0 flex-1">
                      <p className="flex items-baseline justify-between gap-2 text-small">
                        <span className="truncate">{rowTitle(q.kind, q.amount)}</span>
                        <span className="shrink-0 text-label text-ink-tertiary">{q.waited}</span>
                      </p>
                      <p className="truncate text-label text-ink-secondary">
                        {q.customer} · {q.agent}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>

            {/* Decision detail: swaps in one frame with the selected row. */}
            <section className="relative min-h-0 overflow-hidden p-6">
              <Reveal show={arrived} variant="fade">
                <div className="flex items-center gap-3">
                  <AgentAvatar id={AGENT_IDS[sc.agent]!} name={sc.agent} size={32} vendor={sc.vendor === "Built in-house" ? undefined : sc.vendor} />
                  <div className="min-w-0 flex-1">
                    <p className="text-heading font-medium">
                      {rowTitle(sc.kind, sc.amount)} to {sc.customer}
                    </p>
                    <p className="text-small text-ink-secondary">
                      {sc.vendor === "Built in-house" ? `${sc.agent}, built in-house` : `${sc.agent} on ${sc.vendor}`}
                    </p>
                  </div>
                  {status === "approved" ? (
                    <Badge tone="approved" className="status-badge">
                      Approved
                    </Badge>
                  ) : status === "blocked" ? (
                    <Badge tone="rejected" className="status-badge">
                      Blocked
                    </Badge>
                  ) : status === "waiting" ? (
                    <Badge tone="waiting" className="status-badge">
                      Waiting
                    </Badge>
                  ) : (
                    <Badge tone="neutral" className="status-badge">
                      Checking
                    </Badge>
                  )}
                </div>
              </Reveal>

              <p className="mt-6 text-label text-ink-tertiary">Checks</p>
              <div className="mt-2 flex flex-col gap-2">
                {sc.checks.map((c, i) => (
                  <div key={`${s}${i}`} data-camera-target={c.danger ? "found" : undefined}>
                    <StepLine state={checkState(i)} running={c.running} verb={c.verb} object={c.object} detail={c.detail} duration={c.duration} tone={c.danger ? "danger" : "default"} />
                  </div>
                ))}
              </div>

              <div className="mt-6">
                {s === "a" && (
                  <>
                    {/* The decision card and the record line share one slot; the record replaces the card in one frame. */}
                    <div className="relative min-h-36">
                      {!at("a.approved") ? (
                        <Reveal show={at("a.decision")}>
                          <div data-camera-target="decision" className="rounded-[12px] border border-border bg-panel p-4">
                            <p className="text-body font-medium">{heroDecision.a.title}</p>
                            <p className="mt-1 text-small text-ink-secondary">{heroDecision.a.summary}</p>
                            <div className="mt-4 flex gap-2">
                              <span data-pointer-target="approve" {...live(() => act("a.pointer.click"))} className="reveal-late rounded-control bg-primary px-3.5 py-1.5 text-small font-medium text-primary-ink data-[pointer-hover=true]:bg-primary-hover">
                                Approve
                              </span>
                              <span className="rounded-control bg-soft px-3.5 py-1.5 text-small">Change</span>
                              <span className="rounded-control bg-soft px-3.5 py-1.5 text-small">Deny</span>
                            </div>
                          </div>
                        </Reveal>
                      ) : (
                        <div data-camera-target="decision" className="result-in flex items-center gap-2 rounded-[12px] border border-approved-border bg-approved-tint px-4 py-3 text-small">
                          <CheckCircle2 className="size-4 text-approved" aria-hidden />
                          <span className="result-sweep rounded-full px-1 text-ink">{heroDecision.a.record}</span>
                        </div>
                      )}
                    </div>
                    <Reveal show={at("a.suggest")} className="mt-3">
                      <div className="rounded-[12px] border border-border bg-section p-4">
                        <p className="text-small text-ink">{heroDecision.a.suggestion}</p>
                        <span className="reveal-late mt-3 inline-flex rounded-control bg-soft px-3 py-1.5 text-small">Review</span>
                      </div>
                    </Reveal>
                  </>
                )}
                {s === "b" && (
                  <Reveal show={at("b.decision")} variant="result">
                    <div className="rounded-[12px] border border-approved-border bg-approved-tint p-4">
                      <Badge tone="approved" className="result-sweep">
                        <CheckCircle2 aria-hidden />
                        {heroDecision.b.title}
                      </Badge>
                      <p className="mt-2 text-small text-ink-secondary">
                        Policy <span className="font-mono text-ink">{heroDecision.b.policy}</span> · {heroDecision.b.line}
                      </p>
                    </div>
                  </Reveal>
                )}
                {s === "c" && (
                  <Reveal show={at("c.decision")} variant="result">
                    <div className="rounded-[12px] border border-rejected-border bg-rejected-tint p-4">
                      <Badge tone="rejected" className="result-sweep">
                        <Ban aria-hidden />
                        {heroDecision.c.title}
                      </Badge>
                      <p className="mt-2 text-small text-ink">{heroDecision.c.line}</p>
                      <p className="mt-2 text-small text-accent">{heroDecision.c.link}</p>
                    </div>
                  </Reveal>
                )}
              </div>
            </section>
          </div>
        </AppWindow>

        <ScriptedPointer
          rootRef={ref}
          target={!visitor && s === "a" && at("a.pointer.move") ? "approve" : null}
          pressed={s === "a" && at("a.pointer.click")}
          leaving={s !== "a" || at("a.pointer.leave")}
          label={reviewer.first}
          tone={people.priya.tone}
        />
      </Camera>
    </MockupFrame>
  );
}
