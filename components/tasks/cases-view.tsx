"use client";

import { Download, List, ListChecks, ScrollText, Search, Table2, X } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { Button, FilterPill, InlineState, Menu, MenuContent, MenuRadioGroup, MenuRadioItem, MenuTrigger } from "@/components/ui";
import { PageHeader, PageLoading } from "@/components/shell/page-header";
import { cn } from "@/lib/cn";
import { formatCount } from "@/lib/format";
import { stepLabel, type CaseView } from "@/lib/tasks";
import { CaseRows, ORDER } from "./task-detail";
import { CaseTable, casesCsv } from "./case-table";
import { resultOf, ViewTab, type ResultKind } from "./bits";
import { useCases } from "./use-tasks";
import { useRowKeys } from "./use-row-keys";

const PAGE = 100;

const VIEWS = {
  all: { label: "All", test: () => true },
  ai_wrong: { label: "Agent wrong", test: (c: CaseView) => c.grade.status === "graded" && c.grade.ai === "wrong" },
  team_wrong: { label: "Team wrong", test: (c: CaseView) => c.grade.status === "graded" && c.grade.team === "wrong" },
  changed: { label: "Changed after closing", test: (c: CaseView) => Boolean(c.outcome?.changed) },
  open: { label: "Open", test: (c: CaseView) => c.grade.status === "open" },
} as const;
/** The four cells of the team-against-agent grid, opened from it. Not shown as tabs; named in the bar when chosen. */
const CELLS = {
  both_right: { label: "Both right", test: (c: CaseView) => c.grade.status === "graded" && c.grade.ai === "right" && c.grade.team === "right" },
  agent_caught: { label: "Agent caught the team", test: (c: CaseView) => c.grade.status === "graded" && c.grade.ai === "right" && c.grade.team === "wrong" },
  agent_missed: { label: "Agent missed", test: (c: CaseView) => c.grade.status === "graded" && c.grade.ai === "wrong" && c.grade.team === "right" },
  both_wrong: { label: "Both wrong", test: (c: CaseView) => c.grade.status === "graded" && c.grade.ai === "wrong" && c.grade.team === "wrong" },
} as const;
const ALL = { ...VIEWS, ...CELLS };
type ViewKey = keyof typeof ALL;

/** Every case, grouped by result with the agent's errors first. Views in the bar; the workflow filter on the right. */
export function CasesView() {
  const params = useSearchParams();
  const router = useRouter();
  const { data: cases, tasks, error } = useCases();
  const [shown, setShown] = useState(PAGE);
  const view = (params.get("show") as ViewKey) in ALL ? (params.get("show") as ViewKey) : "all";
  const task = params.get("task") ?? "all";
  const display = params.get("display") === "table" ? "table" : "list";
  const source = params.get("source") === "live" || params.get("source") === "past" ? params.get("source")! : "all";
  const [q, setQ] = useState("");
  // Set by "Where the agent fails" on a workflow's page: only the cases where the agent first went wrong at this step.
  const where = params.get("where");
  const set = (k: string, v: string) => {
    const next = new URLSearchParams(params);
    if (v === "all") next.delete(k);
    else next.set(k, v);
    setShown(PAGE);
    router.replace(`/cases${next.size ? `?${next}` : ""}`, { scroll: false });
  };
  const inScope = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return (cases ?? []).filter(
      (c) =>
        (task === "all" || c.taskId === task) &&
        (source === "all" || c.source === source) &&
        (!needle || c.ref.toLowerCase().includes(needle) || (c.title ?? "").toLowerCase().includes(needle)) &&
        (!where || (c.grade.status === "graded" && c.grade.ai === "wrong" && c.grade.where === where)),
    );
  }, [cases, task, source, q, where]);
  const matching = useMemo(() => {
    const m = inScope.filter(ALL[view].test);
    return [...m].sort((a, b) => ORDER.indexOf(resultOf(a.grade)) - ORDER.indexOf(resultOf(b.grade)));
  }, [inScope, view]);
  const totals = useMemo(() => {
    const t = new Map<ResultKind, number>();
    for (const c of matching) t.set(resultOf(c.grade), (t.get(resultOf(c.grade)) ?? 0) + 1);
    return t;
  }, [matching]);
  const visible = useMemo(() => matching.slice(0, shown), [matching, shown]);
  const open = useCallback((c: CaseView) => router.push(`/cases/${c.id}`), [router]);
  const keys = useMemo(() => ({ rowId: (c: CaseView) => c.id }), []);
  const { selected } = useRowKeys(visible, open, keys);
  const icon = <ScrollText aria-hidden strokeWidth={1.75} />;
  if (error) return <><PageHeader title="Cases" icon={icon} /><InlineState className="px-4 py-12" title="Cases did not load." description="Check your connection and reload the page." /></>;
  if (!cases || !tasks) return <PageLoading title="Cases" />;
  const name = (id: string) => tasks.find((t) => t.id === id)?.name ?? id;
  const exportCsv = () => {
    const url = URL.createObjectURL(new Blob([casesCsv(matching, tasks)], { type: "text/csv" }));
    Object.assign(document.createElement("a"), { href: url, download: `warg-cases${task === "all" ? "" : `-${task}`}.csv` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return (
    <>
      <PageHeader
        title="Cases"
        icon={icon}
        views={
          <>
            {(Object.entries(VIEWS) as [keyof typeof VIEWS, (typeof VIEWS)[keyof typeof VIEWS]][]).map(([k, f]) => (
              <ViewTab key={k} active={view === k} onClick={() => set("show", k)} count={inScope.filter(f.test).length}>{f.label}</ViewTab>
            ))}
            {view in CELLS && <ViewTab active onClick={() => set("show", "all")} count={matching.length}>{ALL[view].label}</ViewTab>}
          </>
        }
        actions={
          <>
            {where && (
              <FilterPill pressed icon={<X />} onClick={() => set("where", "all")} aria-label={`Stop showing only cases that failed at ${stepLabel(where).toLowerCase()}`}>
                Failed at {stepLabel(where).toLowerCase()}
              </FilterPill>
            )}
            <label className="relative flex items-center max-md:hidden">
              <Search className="pointer-events-none absolute left-2 size-3.5 text-ink-tertiary" aria-hidden />
              <input
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setShown(PAGE);
                }}
                placeholder="Find a case"
                aria-label="Find a case by its id or subject"
                className="focus-ring h-7 w-44 rounded-tiny border border-border bg-panel pl-7 pr-2 text-small text-ink placeholder:text-ink-tertiary"
              />
            </label>
            <Menu>
              <MenuTrigger asChild>
                <FilterPill dropdown pressed={source !== "all"}>{source === "all" ? "Past and live" : source === "live" ? "Live" : "Past"}</FilterPill>
              </MenuTrigger>
              <MenuContent align="end" width={180}>
                <MenuRadioGroup value={source} onValueChange={(v) => set("source", v)}>
                  <MenuRadioItem value="all">Past and live</MenuRadioItem>
                  <MenuRadioItem value="past">Past</MenuRadioItem>
                  <MenuRadioItem value="live">Live</MenuRadioItem>
                </MenuRadioGroup>
              </MenuContent>
            </Menu>
            <Menu>
              <MenuTrigger asChild>
                <FilterPill dropdown icon={<ListChecks />} pressed={task !== "all"}>{task === "all" ? "Every workflow" : name(task)}</FilterPill>
              </MenuTrigger>
              <MenuContent align="end" width={220}>
                <MenuRadioGroup value={task} onValueChange={(v) => set("task", v)}>
                  <MenuRadioItem value="all">Every workflow</MenuRadioItem>
                  {tasks.map((t) => <MenuRadioItem key={t.id} value={t.id}>{t.name}</MenuRadioItem>)}
                </MenuRadioGroup>
              </MenuContent>
            </Menu>
            <span role="group" aria-label="Display" className="flex items-center rounded-tiny border border-border p-px">
              {(["list", "table"] as const).map((d) => (
                <button key={d} type="button" aria-pressed={display === d} aria-label={d === "list" ? "Show as a list" : "Show each side's values as a table"} title={d === "list" ? "List" : "Table: each side's values"} onClick={() => set("display", d === "list" ? "all" : "table")} className={cn("focus-ring flex size-6 items-center justify-center rounded-[3px] text-ink-tertiary hover:text-ink", display === d && "bg-selected text-ink")}>
                  {d === "list" ? <List className="size-3.5" aria-hidden /> : <Table2 className="size-3.5" aria-hidden />}
                </button>
              ))}
            </span>
            <Button size="sm" variant="ghost" onClick={exportCsv} disabled={!matching.length} aria-label={`Export ${formatCount(matching.length)} cases as CSV`}><Download className="size-3.5" aria-hidden />CSV</Button>
          </>
        }
      />
      <div className="min-h-0 flex-1 overflow-auto">
        {matching.length ? (
          <>
            {display === "table" ? (
              <CaseTable cases={visible} task={task === "all" ? undefined : tasks.find((t) => t.id === task)} name={(id) => tasks.find((t) => t.id === id)} selected={selected} />
            ) : (
              <CaseRows cases={visible} selected={selected} showTask={task === "all" ? name : undefined} grouped={view === "all"} totals={totals} />
            )}
            {matching.length > shown && (
              <div className="flex justify-center py-4">
                <Button size="sm" variant="ghost" onClick={() => setShown((n) => n + PAGE)}>Show {formatCount(Math.min(PAGE, matching.length - shown))} more</Button>
              </div>
            )}
          </>
        ) : (
          <InlineState className="px-4 py-12" title={cases.length ? "No case matches." : "No cases yet."} description={cases.length ? "Try another view, or clear the search." : "Import last month's closed cases from Past cases."} />
        )}
      </div>
    </>
  );
}
