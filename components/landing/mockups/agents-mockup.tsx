"use client";

import { CheckCircle2, Clock } from "lucide-react";
import { AgentAvatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { labels } from "@/content/landing";
import { formatCount, formatPercent } from "@/lib/format";
import { agentRules, agents, agentsFeed } from "@/lib/mock/landing";
import { Camera } from "../motion/camera";
import { AppWindow, live, MockupFrame, Reveal } from "../motion/primitives";
import { useCueTimeline } from "../motion/use-cue-timeline";
import { agentsCues } from "../scripts";
import { FEATURE_FRAME, windowPlace, type Side } from "./frame";

const ROW_CUES = ["row1", "row2", "row3", "row4"] as const;

/** Feature 2, Every agent, one place: four agents from four sources join, then their actions arrive in one feed. */
export function AgentsMockup({ side }: { side: Side }) {
  const { ref, has, act, visitor } = useCueTimeline(agentsCues, { trigger: "in-view" });
  const zoomed = !visitor && has("camera.in") && !has("camera.out");
  const cols = "grid grid-cols-[1.5fr_1fr_.9fr_.9fr] items-center gap-3";
  const total = agents.reduce((n, a) => n + a.week, 0);
  const needs = agents.reduce((n, a) => n + a.week * a.needsPerson, 0) / total;

  return (
    <MockupFrame rootRef={ref} {...FEATURE_FRAME} focus={{ x: 430, y: 40 }} label={labels.agents}>
      <Camera focus={zoomed ? "waiting" : null} scale={1.22}>
      <AppWindow title="Warg" style={windowPlace(side)}>
        <div className="grid h-full grid-cols-[55fr_45fr]">
          <section className="border-r border-border p-5">
            <p className="mb-4 text-heading font-medium text-ink">Agents</p>
            <div className={`${cols} border-b border-border pb-2 text-label text-ink-tertiary`}>
              <span>Agent</span>
              <span>Vendor</span>
              <span className="text-right">This week</span>
              <span className="text-right">Needs a person</span>
            </div>
            {agents.map((a, i) => (
              <Reveal key={a.id} show={has(ROW_CUES[i]!)} variant="row-x">
                <div className={`${cols} border-b border-border py-3 text-small`}>
                  <span className="flex min-w-0 items-center gap-2.5">
                    <AgentAvatar id={`agt_${a.id}`} name={a.name} size={24} />
                    <span className="truncate text-ink">{a.name}</span>
                  </span>
                  <span className="truncate text-ink-secondary">{a.vendor}</span>
                  <span className="tabular text-right">{formatCount(a.week)}</span>
                  <span className="tabular text-right text-ink-secondary">{formatPercent(a.needsPerson)}</span>
                </div>
              </Reveal>
            ))}
            <Reveal show={has("row4")} variant="fade">
              <div className={`${cols} py-3 text-small`}>
                <span className="text-ink-secondary">All agents</span>
                <span />
                <span className="tabular text-right">{formatCount(total)}</span>
                <span className="tabular text-right text-ink-secondary">{formatPercent(needs, 1)}</span>
              </div>
            </Reveal>
            <p className="mb-2 mt-6 text-label text-ink-tertiary">One set of rules, for every agent</p>
            <ul className="overflow-hidden rounded-card border border-border">
              {agentRules.map((r) => (
                <li key={r.rule} className="flex items-center justify-between gap-3 border-b border-border px-3.5 py-2.5 text-small last:border-b-0">
                  <span className="text-ink">{r.rule}</span>
                  <span className="shrink-0 text-label text-ink-tertiary">{r.outcome}</span>
                </li>
              ))}
            </ul>
          </section>
          <section className="py-5 pl-5 pr-10">
            <p className="mb-4 text-heading font-medium text-ink">Live actions</p>
            <ul className="flex flex-col gap-2">
              {agentsFeed.map((f) => (
                <li key={f.cue}>
                  <Reveal show={has(f.cue)} variant={"waiting" in f ? "result" : "row"}>
                    <div data-camera-target={"waiting" in f ? "waiting" : undefined} className={`status-badge rounded-card border bg-panel px-3.5 py-3 ${"waiting" in f && has("feed4") && !has("feed4.done") ? "border-waiting-border" : "border-border"}`}>
                      <p className="flex items-center justify-between gap-2 text-small">
                        <span className="text-ink">{f.text}</span>
                        <span className="text-label text-ink-tertiary">{f.agent}</span>
                      </p>
                      <div className="mt-1.5">
                        {"waiting" in f ? (
                          has("feed4.done") ? (
                            <div className="result-in">
                              <Badge tone="approved" className="result-sweep">
                                <CheckCircle2 aria-hidden />
                                {f.decided}
                              </Badge>
                              <p className="mt-1.5 text-label text-ink-secondary">{f.reason}</p>
                            </div>
                          ) : (
                            <div className="flex items-center justify-between gap-2">
                              <Badge tone="waiting">
                                {has("feed4") ? <span className="spin-running inline-block size-3 rounded-full border-[1.5px] border-current border-r-transparent" /> : <Clock aria-hidden />}
                                {f.outcome}
                              </Badge>
                              {has("feed4") && (
                                <span className="flex gap-1.5">
                                  <span {...live(() => act("feed4.done"))} className="rounded-control bg-primary px-2.5 py-1 text-label font-medium text-primary-ink">
                                    Approve
                                  </span>
                                  <span className="rounded-control border border-border px-2.5 py-1 text-label text-ink">Reject</span>
                                </span>
                              )}
                            </div>
                          )
                        ) : (
                          <span className="text-label text-approved">{f.outcome}</span>
                        )}
                      </div>
                    </div>
                  </Reveal>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </AppWindow>
      </Camera>
    </MockupFrame>
  );
}
