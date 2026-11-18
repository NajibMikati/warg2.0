"use client";

import { ListChecks, X } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { Button, FilterPill, InlineState, Menu, MenuContent, MenuRadioGroup, MenuRadioItem, MenuTrigger } from "@/components/ui";
import { PageHeader, PageLoading, Toolbar } from "@/components/shell/page-header";
import { formatCount } from "@/lib/format";
import { stepLabel, type CaseView } from "@/lib/tasks";
import { CaseRows } from "./task-detail";
import { useCases } from "./use-tasks";
import { useRowKeys } from "./use-row-keys";

const PAGE = 100;

const FILTERS = {
  all: { label: "All", test: () => true },
  ai_wrong: { label: "Agent wrong", test: (c: CaseView) => c.grade.status === "graded" && c.grade.ai === "wrong" },
  team_wrong: { label: "Team wrong", test: (c: CaseView) => c.grade.status === "graded" && c.grade.team === "wrong" },
  changed: { label: "Changed after closing", test: (c: CaseView) => Boolean(c.outcome?.changed) },
  open: { label: "Open", test: (c: CaseView) => c.grade.status === "open" },
} as const;
type Filter = keyof typeof FILTERS;

const GROUPS = [
  { key: "ai_wrong", label: "Agent wrong", test: (c: CaseView) => c.grade.status === "graded" && c.grade.ai === "wrong" },
  { key: "team_wrong", label: "Team wrong, agent right", test: (c: CaseView) => c.grade.status === "graded" && c.grade.team === "wrong" },
  { key: "right", label: "Both right", test: (c: CaseView) => c.grade.status === "graded" },
  { key: "open", label: "Open", test: () => true },
] as const;

/** Every case, with the team's track and the AI's side by side. Built from 2.0's Decisions page. */
export function CasesView() {
  const params = useSearchParams();
  const router = useRouter();
  const { data: cases, tasks, error } = useCases();
  const [shown, setShown] = useState(PAGE);
  const filter = (params.get("show") as Filter) in FILTERS ? (params.get("show") as Filter) : "all";
  const task = params.get("task") ?? "all";
  // Set by "Where the AI fails" on a task's page: only the cases where the AI first went wrong at this step.
  const where = params.get("where");
  const set = (k: string, v: string) => {
    const next = new URLSearchParams(params);
    if (v === "all") next.delete(k);
    else next.set(k, v);
    setShown(PAGE);
    router.replace(`/cases${next.size ? `?${next}` : ""}`, { scroll: false });
  };
  const matching = useMemo(
    () => (cases ?? []).filter((c) => (task === "all" || c.taskId === task) && FILTERS[filter].test(c) && (!where || (c.grade.status === "graded" && c.grade.ai === "wrong" && c.grade.where === where))),
    [cases, task, filter, where],
  );
  // Grouped by result, the way Linear groups by status: what needs a look first, open cases last.
  const grouped = useMemo(() => {
    const rank = (c: CaseView) => GROUPS.findIndex((g) => g.test(c));
    return [...matching].sort((a, b) => rank(a) - rank(b));
  }, [matching]);
  const counts = useMemo(() => new Map(GROUPS.map((g) => [g.key, matching.filter(g.test).length])), [matching]);
  const groupOf = useCallback((c: CaseView) => {
    const g = GROUPS.find((x) => x.test(c))!;
    return { key: g.key, label: g.label, count: counts.get(g.key) ?? 0 };
  }, [counts]);
  const visible = useMemo(() => grouped.slice(0, shown), [grouped, shown]);
  const open = useCallback((c: CaseView) => router.push(`/cases/${c.id}`), [router]);
  const keys = useMemo(() => ({ rowId: (c: CaseView) => c.id }), []);
  const { selected } = useRowKeys(visible, open, keys);
  if (error) return <><PageHeader title="Cases" /><InlineState className="px-4 py-12" title="Cases did not load." description="Check your connection and reload the page." /></>;
  if (!cases || !tasks) return <PageLoading title="Cases" />;
  const name = (id: string) => tasks.find((t) => t.id === id)?.name ?? id;
  return (
    <>
      <PageHeader title="Cases" count={formatCount(matching.length)} />
      <Toolbar>
        <div role="group" aria-label="Show" className="flex items-center gap-2">
          {Object.entries(FILTERS).map(([k, f]) => (
            <FilterPill key={k} pressed={filter === k} onClick={() => set("show", k)}>{f.label}</FilterPill>
          ))}
        </div>
        <div className="flex-1" />
        {where && (
          <FilterPill pressed icon={<X />} onClick={() => set("where", "all")} aria-label={`Stop showing only cases that failed at ${stepLabel(where).toLowerCase()}`}>
            Failed at {stepLabel(where).toLowerCase()}
          </FilterPill>
        )}
        <Menu>
          <MenuTrigger asChild>
            <FilterPill dropdown icon={<ListChecks />} pressed={task !== "all"}>
              {task === "all" ? "Workflow" : name(task)}
            </FilterPill>
          </MenuTrigger>
          <MenuContent align="end" width={220}>
            <MenuRadioGroup value={task} onValueChange={(v) => set("task", v)}>
              <MenuRadioItem value="all">Every workflow</MenuRadioItem>
              {tasks.map((t) => (
                <MenuRadioItem key={t.id} value={t.id}>{t.name}</MenuRadioItem>
              ))}
            </MenuRadioGroup>
          </MenuContent>
        </Menu>
      </Toolbar>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {matching.length ? (
          <>
            <CaseRows cases={visible} selected={selected} showTask={task === "all" ? name : undefined} group={groupOf} />
            {matching.length > shown && (
              <div className="flex justify-center py-6">
                <Button onClick={() => setShown((n) => n + PAGE)}>Show {formatCount(Math.min(PAGE, matching.length - shown))} more</Button>
              </div>
            )}
          </>
        ) : (
          <InlineState className="px-4 py-12" title={cases.length ? "No case matches." : "No cases yet."} description={cases.length ? "Try another filter." : "Import last month's closed cases from Past cases."} />
        )}
      </div>
    </>
  );
}
