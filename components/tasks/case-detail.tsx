"use client";

import { Bot, CircleSlash, History, Lock, Users } from "lucide-react";
import Link from "next/link";
import { Badge, Banner, InlineState } from "@/components/ui";
import { DetailHeader, PageHeader, PageLoading } from "@/components/shell/page-header";
import { cn } from "@/lib/cn";
import { formatLongDate } from "@/lib/format";
import { stepLabel, type CaseView, type GradeField, type Step, type TaskView } from "@/lib/tasks";
import { SideBadge } from "./verdict-bits";
import { useCase } from "./use-tasks";

type Value = string | number | boolean;

/** A field's value in words: money fields are in cents, as the API sends them. */
function show(field: GradeField | undefined, name: string, v: Value | undefined) {
  if (v === undefined) return "not set";
  if (typeof v === "boolean") return v ? "yes" : "no";
  if (typeof v === "number" && (field?.kind === "amount" || ["amount", "reserve"].includes(name))) return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(v / 100);
  return String(v);
}

function Track({ title, icon, steps, task, right, note }: { title: string; icon: React.ReactNode; steps: Step[]; task: TaskView; right?: Record<string, Value>; note: string }) {
  const graded = new Map(task.fields.map((f) => [f.name, f]));
  const wrong = (name: string, v: Value) => {
    const f = graded.get(name);
    if (!f || !right) return false;
    const r = right[name];
    if (f.kind === "amount") return !(typeof v === "number" && typeof r === "number" && Math.abs(v - r) <= f.tolerance);
    return v !== r;
  };
  return (
    <section className="min-w-0 rounded-card border border-border bg-panel">
      <header className="flex items-center gap-2 border-b border-border px-4 py-3">
        <span className="text-ink-secondary [&_svg]:size-4">{icon}</span>
        <h2 className="text-body font-medium text-ink">{title}</h2>
        <span className="flex-1" />
        <span className="text-small text-ink-secondary">{note}</span>
      </header>
      {steps.length ? (
        <ol className="flex flex-col">
          {steps.map((s, i) => {
            const entries = Object.entries(s.fields);
            const bad = entries.some(([k, v]) => wrong(k, v));
            return (
              <li key={i} className={cn("flex gap-3 border-b border-border px-4 py-3 last:border-b-0", bad && "bg-rejected-tint/50")}>
                <span className="tabular mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-sunken text-micro text-ink-secondary">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-body text-ink">{stepLabel(s.action)}</span>
                    {bad && <Badge tone="rejected" icon={<CircleSlash aria-hidden />}>Differs from the outcome</Badge>}
                  </div>
                  {entries.length > 0 && (
                    <dl className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-small">
                      {entries.map(([k, v]) => (
                        <div key={k} className="flex gap-1.5">
                          <dt className="text-ink-secondary">{k.replace(/_/g, " ")}</dt>
                          <dd className={cn("tabular", wrong(k, v) ? "font-medium text-rejected" : "text-ink")}>{show(graded.get(k), k, v)}</dd>
                        </div>
                      ))}
                    </dl>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      ) : (
        <InlineState className="py-8" title="No steps yet." description="They appear here as they happen." />
      )}
    </section>
  );
}

/** One case, handled twice. The team's steps ran as usual. The AI's were captured, answered, and never sent. */
export function CaseDetail({ id }: { id: string }) {
  const { data, error } = useCase(id);
  if (error) return <><PageHeader title="Case" /><InlineState className="px-4 py-12" title="This case did not load." description="Check your connection and reload the page." /></>;
  if (data === undefined) return <PageLoading title="Case" />;
  if (data === null) return <><PageHeader title="Case" /><InlineState className="px-4 py-12" title="No such case." description={<Link href="/cases" className="underline">Every case</Link>} /></>;
  const { case: c, task } = data;
  return <CaseBody c={c} task={task} />;
}

function CaseBody({ c, task }: { c: CaseView; task: TaskView }) {
  const g = c.grade;
  const right = c.outcome?.fields;
  return (
    <>
      <DetailHeader
        backHref={`/tasks/${task.id}`}
        backLabel={task.name}
        title={c.ref}
        chips={<Badge tone={c.source === "live" ? "accent" : "neutral"}>{c.source === "live" ? "Live, in shadow" : "Past case"}</Badge>}
        meta={
          <>
            <span>{task.name}</span>
            {c.title && (
              <>
                <span aria-hidden>·</span>
                <span>{c.title}</span>
              </>
            )}
            {c.openedAt && (
              <>
                <span aria-hidden>·</span>
                <span>Opened {formatLongDate(c.openedAt)}</span>
              </>
            )}
          </>
        }
      />
      <div className="min-h-0 flex-1 overflow-y-auto">
        {c.outcome?.changed && (
          <Banner tone="neutral" bleed icon={<History aria-hidden />}>
            <b className="font-medium">Changed after closing.</b> {c.outcome.changed}. Both sides are graded against the final outcome, so this changed the grades.
          </Banner>
        )}
        <div className="flex flex-col gap-6 px-8 py-6 max-md:px-4">
          <section className="rounded-card border border-border bg-sunken px-4 py-4">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <div className="min-w-0 flex-1">
                <h2 className="text-body font-medium text-ink">What really happened</h2>
                {right ? (
                  <dl className="mt-1 flex flex-wrap gap-x-5 gap-y-1 text-body">
                    {task.fields.map((f) => (
                      <div key={f.name} className="flex gap-1.5">
                        <dt className="text-ink-secondary">{f.name.replace(/_/g, " ")}</dt>
                        <dd className="tabular font-medium text-ink">{show(f, f.name, right[f.name])}</dd>
                      </div>
                    ))}
                  </dl>
                ) : (
                  <p className="mt-1 text-body text-ink-secondary">This case is still open. It is graded once its outcome reaches {task.reads?.outcomes ?? "the system of record"}.</p>
                )}
              </div>
              <div className="flex items-center gap-4">
                <span className="flex items-center gap-2 text-small text-ink-secondary">Team <SideBadge grade={g} side="team" /></span>
                <span className="flex items-center gap-2 text-small text-ink-secondary">AI <SideBadge grade={g} side="ai" /></span>
              </div>
            </div>
            {g.status === "graded" && g.where && (
              <p className="mt-3 border-t border-border pt-3 text-small text-ink-secondary">
                The AI first went wrong at <b className="font-medium text-ink">{stepLabel(g.where).toLowerCase()}</b>, on {g.aiMisses.join(" and ")}.
              </p>
            )}
          </section>
          <div className="grid grid-cols-2 gap-4 max-lg:grid-cols-1">
            <Track title="The team" icon={<Users />} steps={c.team} task={task} right={right} note="Ran as usual" />
            <Track title="The AI" icon={<Bot />} steps={c.ai} task={task} right={right} note="Captured, never sent" />
          </div>
          <p className="flex items-center gap-2 text-small text-ink-secondary">
            <Lock className="size-3.5" aria-hidden /> The AI&apos;s actions on this case were answered as the real system would, and reached no customer and no live system. Every step is on the record.
          </p>
        </div>
      </div>
    </>
  );
}
