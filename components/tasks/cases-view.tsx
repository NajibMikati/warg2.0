"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button, InlineState, Tabs, TabsList, TabsTrigger } from "@/components/ui";
import { PageHeader, PageLoading, Toolbar } from "@/components/shell/page-header";
import { formatCount } from "@/lib/format";
import type { CaseView } from "@/lib/tasks";
import { CaseRows } from "./task-detail";
import { useCases } from "./use-tasks";

const PAGE = 100;

const FILTERS = {
  all: { label: "All", test: () => true },
  ai_wrong: { label: "AI wrong", test: (c: CaseView) => c.grade.status === "graded" && c.grade.ai === "wrong" },
  team_wrong: { label: "Team wrong", test: (c: CaseView) => c.grade.status === "graded" && c.grade.team === "wrong" },
  changed: { label: "Changed after closing", test: (c: CaseView) => Boolean(c.outcome?.changed) },
  open: { label: "Open", test: (c: CaseView) => c.grade.status === "open" },
} as const;
type Filter = keyof typeof FILTERS;

/** Every case, with the team's track and the AI's side by side. Built from 2.0's Decisions page. */
export function CasesView() {
  const params = useSearchParams();
  const router = useRouter();
  const { data: cases, tasks, error } = useCases();
  const [shown, setShown] = useState(PAGE);
  const filter = (params.get("show") as Filter) in FILTERS ? (params.get("show") as Filter) : "all";
  const task = params.get("task") ?? "all";
  const set = (k: string, v: string) => {
    const next = new URLSearchParams(params);
    if (v === "all") next.delete(k);
    else next.set(k, v);
    setShown(PAGE);
    router.replace(`/cases${next.size ? `?${next}` : ""}`, { scroll: false });
  };
  if (error) return <><PageHeader title="Cases" /><InlineState className="px-4 py-12" title="Cases did not load." description="Check your connection and reload the page." /></>;
  if (!cases || !tasks) return <PageLoading title="Cases" />;
  const name = (id: string) => tasks.find((t) => t.id === id)?.name ?? id;
  const matching = cases.filter((c) => (task === "all" || c.taskId === task) && FILTERS[filter].test(c));
  return (
    <>
      <PageHeader title="Cases" count={formatCount(matching.length)} />
      <Toolbar className="gap-4">
        <Tabs value={filter} onValueChange={(v) => set("show", v)}>
          <TabsList>
            {Object.entries(FILTERS).map(([k, f]) => (
              <TabsTrigger key={k} value={k}>{f.label}</TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <div className="flex-1" />
        <label className="flex items-center gap-2 text-small text-ink-secondary">
          Task
          <select value={task} onChange={(e) => set("task", e.target.value)} className="focus-ring h-8 rounded-control border border-border-strong bg-panel px-2 text-body text-ink">
            <option value="all">Every task</option>
            {tasks.map((t) => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
        </label>
      </Toolbar>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {matching.length ? (
          <>
            <CaseRows cases={matching.slice(0, shown)} showTask={task === "all" ? name : undefined} />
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
