"use client";

import { Ban, Bot, Clock, Download, Eye, Hand, Users } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { AgentAvatar, Banner, Button, DateRangePicker, InlineState, MetricCard, Tabs, TabsList, TabsTrigger, toast, type DateRange } from "@/components/ui";
import { ReplaySection } from "./replay-section";
import { useLive } from "@/components/live/live-provider";
import { PageHeader } from "@/components/shell/page-header";
import { TODAY } from "@/lib/clock";
import { getAgent, getWorkspace, listAgents, MINUTES_PER_REVIEW, shadowReport } from "@/lib/data";
import { formatCount, formatEffort, formatMoney, formatMoneyShort, SHORT_MONEY } from "@/lib/format";
import { formatRange } from "@/components/ui/date-picker";
import { buildPdf, downloadBlob } from "@/lib/pdf";
import { useAppState } from "@/lib/store";

/** The demo lives on a fixed date, and a real workspace on today. */
const minusFrom = (today: string, days: number) => new Date(new Date(`${today}T12:00:00Z`).getTime() - days * 86_400_000).toISOString().slice(0, 10);

/** What Warg would have done while only watching: the proof every new customer starts with (ADDENDUM-02 C1). */
export function ShadowReport() {
  const { shadow } = useAppState();
  const live = useLive();
  const [tab, setTab] = useState<"watch" | "replay">("watch");
  const [today] = useState(() => (live ? new Date().toLocaleDateString("en-CA") : TODAY));
  const minus = (days: number) => minusFrom(today, days);
  const [range, setRange] = useState<DateRange>({ start: minus(29), end: today });
  const r = shadowReport(range.start, range.end);
  const label = formatRange(range);
  const watching = live ? listAgents().filter((a) => a.watchOnly) : shadow.workspace ? listAgents() : listAgents().filter((a) => shadow.agents.includes(a.id));
  return (
    <>
      <PageHeader
        title="Shadow report"
        count={tab === "replay" ? "Looking back" : label}
        actions={
          <>
            <div className={tab === "replay" ? "hidden" : "w-60"}>
              <DateRangePicker
                value={range}
                onChange={setRange}
                max={today}
                min={live ? undefined : "2026-07-01"}
                presets={[
                  { label: "Last 7 days", range: { start: minus(6), end: today } },
                  { label: "Last 30 days", range: { start: minus(29), end: today } },
                  { label: "This month", range: { start: `${today.slice(0, 7)}-01`, end: today } },
                  ...(live ? [] : [{ label: "September 2026", range: { start: "2026-09-01", end: "2026-09-30" } }]),
                ]}
              />
            </div>
            {tab === "watch" && (
              <Button
                icon={<Download />}
                onClick={() => void exportShadowPdf(r, `Shadow report, ${label}`, "What Warg would have decided under your policies. Every action ran as it did; nothing was held.", "warg-shadow-report.pdf")}
              >
                Export PDF
              </Button>
            )}
          </>
        }
      />
      <div className="min-h-0 flex-1 overflow-y-auto">
        {live && (
          <Tabs value={tab} onValueChange={(v) => setTab(v as "watch" | "replay")}>
            <TabsList className="px-8 pt-3 max-md:px-4">
              <TabsTrigger value="watch">Watch only</TabsTrigger>
              <TabsTrigger value="replay">Replay</TabsTrigger>
            </TabsList>
          </Tabs>
        )}
        {tab === "replay" ? <ReplaySection /> : <>
        <Banner tone="info" bleed icon={<Eye aria-hidden />}>
          {live
            ? watching.length
              ? `Watching only: ${watching.map((a) => a.name).join(", ")}. These actions run, and Warg records what it would have decided. This report counts only them.`
              : "No agent is in Watch only, so nothing new is being added to this report. Turn it on from an agent's settings."
            : watching.length
            ? `${shadow.workspace ? "Watch only is on for the whole workspace." : `Watching only: ${watching.map((a) => a.name).join(", ")}.`} Warg records what it would decide and lets every action through.`
            : "Every agent is live. This report shows what Warg's policies would have done over the same actions."}{" "}
          <Link href={live ? "/agents" : "/settings/general"} className="underline decoration-1 underline-offset-3">
            {live ? "Your agents" : "Watch only settings"}
          </Link>
        </Banner>
        {live && r.actions === 0 ? (
          <InlineState className="px-4 py-12" title="Nothing watched in these dates." description="Put an agent in Watch only, and each action it proposes shows here with what Warg would have decided. To look back instead, use Replay." />
        ) : (
          <ReportBody r={r} />
        )}
        </>}
      </div>
    </>
  );
}

type ReportFigures = ReturnType<typeof shadowReport>;

/** The figures and the table by agent, for what Warg watched and for what it replayed. */
export function ReportBody({ r, watchedLabel = "actions watched" }: { r: ReportFigures; watchedLabel?: string }) {
  return (
    <>
        <div className="grid grid-cols-5 gap-4 bg-sunken px-8 py-6 max-xl:grid-cols-3 max-md:grid-cols-1 max-md:px-4">
          <MetricCard label="Would decide automatically" icon={<Bot />} value={r.automatic} detail={<>of <b>{formatCount(r.actions)}</b> {watchedLabel}</>} />
          <MetricCard label="Would send to people" icon={<Users />} value={r.people} detail="held for a decision" />
          <MetricCard label="Would block" icon={<Ban />} value={r.blocked} detail="stopped before running" />
          <MetricCard label="Money held for review" icon={<Hand />} value={r.held} format={SHORT_MONEY} exact={formatMoney(r.held)} detail="a person would have seen it first" />
          <MetricCard label="Approver time saved" icon={<Clock />} value={r.minutesSaved < 60 ? r.minutesSaved : Math.round(r.minutesSaved / 60)} detail={`${r.minutesSaved < 60 ? "minutes" : "hours"}, at about ${MINUTES_PER_REVIEW} minutes per review`} />
        </div>
        <section className="px-8 py-6 max-md:px-4">
          <h2 className="mb-3 text-heading font-semibold text-ink">By agent</h2>
          <div className="overflow-x-auto"><table className="w-full min-w-120 border-separate border-spacing-0 overflow-hidden rounded-card border border-border text-body">
            <thead>
              <tr className="text-label text-ink-secondary">
                {["Agent", "Automatic", "To people", "Blocked", "Money held"].map((h, i) => (
                  <th key={h} className={`h-9 border-b border-border px-4 font-normal ${i ? "text-right" : "text-left"}`}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {r.byAgent.map((a) => (
                <tr key={a.agentId}>
                  <td className="h-12 border-b border-border px-4">
                    <span className="flex items-center gap-2.5">
                      <AgentAvatar id={a.agentId} name={getAgent(a.agentId)?.name ?? ""} size={24} />
                      {getAgent(a.agentId)?.name}
                    </span>
                  </td>
                  <td className="tabular border-b border-border px-4 text-right">{formatCount(a.automatic)}</td>
                  <td className="tabular border-b border-border px-4 text-right">{formatCount(a.people)}</td>
                  <td className="tabular border-b border-border px-4 text-right">{formatCount(a.blocked)}</td>
                  <td className="tabular border-b border-border px-4 text-right">{formatMoneyShort(a.held)}</td>
                </tr>
              ))}
            </tbody>
          </table></div>
        </section>
    </>
  );
}

/** The same report as a PDF to forward. */
export async function exportShadowPdf(r: ReportFigures, title: string, note: string, file: string) {
  downloadBlob(
    await buildPdf({
      kind: "Shadow report",
      title,
      meta: [getWorkspace().name, note],
      figures: [
        { value: formatCount(r.actions), label: "actions" },
        { value: formatCount(r.automatic), label: "would decide automatically" },
        { value: formatCount(r.people), label: "would send to people" },
        { value: formatMoneyShort(r.held), label: "would hold for review" },
      ],
      sections: [
        {
          heading: "What Warg would have done",
          rows: [
            { label: "Decided automatically", value: formatCount(r.automatic), tone: "done" },
            { label: "Sent to people", value: formatCount(r.people) },
            { label: "Blocked", value: formatCount(r.blocked), tone: r.blocked ? "open" : "ink" },
            { label: "Money held for review", value: formatMoney(r.held) },
            { label: "Approver time saved", value: `${formatEffort(r.minutesSaved)}, at about ${MINUTES_PER_REVIEW} minutes per review`, tone: "muted" },
          ],
        },
        {
          heading: "By agent",
          rows: r.byAgent.map((a) => ({ label: getAgent(a.agentId)?.name ?? "", value: `${formatCount(a.automatic)} automatic, ${formatCount(a.people)} to people, ${formatCount(a.blocked)} blocked, ${formatMoneyShort(a.held)} held` })),
        },
      ],
    }),
    file,
  );
  toast("Export ready.", { body: `${file} is in Downloads.` });
}
