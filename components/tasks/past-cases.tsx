"use client";

import { FileUp, History, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Badge, Banner, Button, InlineState, Input, toast } from "@/components/ui";
import { PageHeader, PageLoading } from "@/components/shell/page-header";
import { useLive } from "@/components/live/live-provider";
import { formatCount, formatShortDate } from "@/lib/format";
import { demoImports, MAX_IMPORT_CASES, pct } from "@/lib/tasks";
import { VerdictBadge } from "./verdict-bits";
import { useTasks } from "./use-tasks";

/** The shape of one case in an import file. Shown on the page, so nobody has to find the docs first. */
const EXAMPLE = `{
  "cases": [
    {
      "id": "ord_48213",
      "closed_at": "2026-09-14T15:30:00Z",
      "team": [{ "action": "issue_refund", "fields": { "decision": "refund", "amount": 4200 } }],
      "ai":   [{ "action": "issue_refund", "fields": { "decision": "refund", "amount": 4200 } }],
      "outcome": { "fields": { "decision": "refund", "amount": 4200 } }
    }
  ]
}`;

async function post(path: string, body: unknown) {
  const r = await fetch(path, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: typeof body === "string" ? body : JSON.stringify(body) });
  const out = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(out?.error?.message ?? "That did not work. Try again.");
  return out;
}

/** A signed-in workspace's first step: name a task and the bar it must clear. */
function NewTask({ onMade }: { onMade: () => void }) {
  const [name, setName] = useState("");
  const [bar, setBar] = useState("98");
  const [fields, setFields] = useState("decision, amount");
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const list = fields.split(",").map((f) => f.trim()).filter(Boolean);
      await post("/v1/tasks", { name, bar: Number(bar) / 100, fields: list.map((f) => (/amount|reserve|total/.test(f) ? { name: f, kind: "amount", tolerance: 0 } : { name: f, kind: "exact" })) });
      toast("Task added.", { body: "Import its past cases next." });
      onMade();
    } catch (err) {
      toast((err as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <form onSubmit={submit} className="grid grid-cols-[minmax(0,1.4fr)_8rem_minmax(0,1.4fr)_auto] items-end gap-3 rounded-card border border-border bg-panel p-4 max-lg:grid-cols-1">
      <label className="flex flex-col gap-1.5 text-small text-ink-secondary">
        Task
        <Input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Refund requests" />
      </label>
      <label className="flex flex-col gap-1.5 text-small text-ink-secondary">
        Bar, in %
        <Input required type="number" min={50} max={99.9} step={0.1} value={bar} onChange={(e) => setBar(e.target.value)} />
      </label>
      <label className="flex flex-col gap-1.5 text-small text-ink-secondary">
        Graded on these fields
        <Input required value={fields} onChange={(e) => setFields(e.target.value)} />
      </label>
      <Button type="submit" variant="primary" icon={<Plus />} loading={busy}>Add task</Button>
    </form>
  );
}

function Import({ tasks }: { tasks: { id: string; name: string }[] }) {
  const live = useLive();
  const router = useRouter();
  const [task, setTask] = useState(tasks[0]?.id ?? "");
  const [busy, setBusy] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const run = async (f: File) => {
    if (!live) {
      toast("This is the demo.", { body: "Sign up to import your own cases. Nothing here is sent anywhere." });
      return;
    }
    setBusy(true);
    try {
      const out = await post(`/v1/tasks/${encodeURIComponent(task)}/cases`, await f.text());
      toast(`${formatCount(out.imported)} cases imported.`, { body: out.skipped ? `${formatCount(out.skipped)} were already here and were skipped.` : `Verdict: ${out.verdict.verdict === "go" ? "go" : "not yet"}.` });
      router.push(`/tasks/${encodeURIComponent(task)}`);
    } catch (err) {
      toast((err as Error).message);
    } finally {
      setBusy(false);
      if (file.current) file.current.value = "";
    }
  };
  return (
    <section className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] gap-6 rounded-card border border-border bg-panel p-5 max-lg:grid-cols-1">
      <div className="flex flex-col gap-3">
        <h2 className="text-heading font-semibold text-ink">Import last month&apos;s closed cases</h2>
        <p className="text-body text-ink-secondary">
          Their outcomes are already known, so a first verdict needs no live system at all. Each case holds the team&apos;s steps, the AI&apos;s steps from running it on the same case, and what really happened. Up to {formatCount(MAX_IMPORT_CASES)} cases a file; a case already imported is skipped.
        </p>
        <label className="flex flex-col gap-1.5 text-small text-ink-secondary">
          Task
          <select value={task} onChange={(e) => setTask(e.target.value)} className="focus-ring h-9 rounded-control border border-border-strong bg-panel px-2 text-body text-ink">
            {tasks.map((t) => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
        </label>
        <input ref={file} type="file" accept="application/json,.json" className="sr-only" aria-label="Case file" onChange={(e) => e.target.files?.[0] && void run(e.target.files[0])} />
        <div>
          <Button variant="primary" icon={<FileUp />} loading={busy} disabled={!task} onClick={() => file.current?.click()}>Choose a file</Button>
        </div>
      </div>
      <pre className="overflow-x-auto rounded-control bg-sunken p-4 font-mono text-small text-ink" aria-label="An example file">{EXAMPLE}</pre>
    </section>
  );
}

/**
 * Past cases: the first step for every new customer, and 2.0's Replays page running the AI instead of rules. Warg runs
 * the AI on last month's closed cases, grades each against what really happened, and returns a first verdict.
 */
export function PastCases() {
  const live = useLive();
  const { data: tasks, error } = useTasks();
  if (error) return <><PageHeader title="Past cases" /><InlineState className="px-4 py-12" title="Tasks did not load." description="Check your connection and reload the page." /></>;
  if (!tasks) return <PageLoading title="Past cases" />;
  const imports = live ? [] : demoImports();
  return (
    <>
      <PageHeader title="Past cases" count="Last month first" />
      <div className="min-h-0 flex-1 overflow-y-auto">
        <Banner tone="info" bleed icon={<History aria-hidden />}>
          Past cases touch no live system. Warg reads closed cases and their outcomes, and the AI&apos;s answers are graded against them. Nothing is sent anywhere.
        </Banner>
        <div className="flex flex-col gap-6 px-8 py-6 max-md:px-4">
          {live && (
            <section className="flex flex-col gap-3">
              <h2 className="text-heading font-semibold text-ink">{tasks.length ? "Add another task" : "Start with one task"}</h2>
              <NewTask onMade={() => window.location.reload()} />
            </section>
          )}
          {tasks.length > 0 && <Import tasks={tasks} />}
          {!live && (
            <section>
              <h2 className="mb-3 text-heading font-semibold text-ink">Imports</h2>
              <ul className="flex flex-col gap-2">
                {imports.map((i) => (
                  <li key={i.taskId} className="relative grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto] items-center gap-6 rounded-card border border-border bg-panel px-5 py-4 hover:border-border-strong max-lg:grid-cols-1 max-lg:gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <Link href={`/tasks/${i.taskId}`} className="focus-ring rounded-tiny text-body font-medium text-ink after:absolute after:inset-0">{i.task}</Link>
                        <Badge>{formatCount(i.cases)} cases</Badge>
                      </div>
                      <div className="mt-1 text-small text-ink-secondary">
                        From {i.from}, outcomes from {i.outcomes} · {i.first && i.last ? `${formatShortDate(i.first)} to ${formatShortDate(i.last)}` : ""} · imported {formatShortDate(i.importedAt)}
                      </div>
                    </div>
                    <div className="text-small text-ink-secondary">
                      First verdict: AI right <b className="tabular font-medium text-ink">{pct(i.verdict.rate)}</b>, at least {pct(i.verdict.lower)}
                    </div>
                    <VerdictBadge verdict={i.verdict} />
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-small text-ink-secondary">
                The first verdict is on past cases alone. Each task&apos;s page adds the live cases graded since, beside the team.
              </p>
            </section>
          )}
        </div>
      </div>
    </>
  );
}
