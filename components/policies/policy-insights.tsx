"use client";

import { AlertTriangle, FlaskConical } from "lucide-react";
import { useMemo, useState } from "react";
import { Input, SegmentedControl, Select } from "@/components/ui";
import { cn } from "@/lib/cn";
import { factsFor, policyImpact, policyPast } from "@/lib/data";
import { formatCount } from "@/lib/format";
import { evaluate, rulesOf, warningsFor, type Facts } from "@/lib/policy-eval";
import { conditionFields } from "@/lib/policy-language";
import type { PolicyNode } from "@/lib/types";

/** Inline warnings for rules that can never run or that overlap (ADDENDUM-02 B3.26). */
export function RuleWarnings({ nodes, noun }: { nodes: PolicyNode[]; noun: string }) {
  const list = warningsFor(nodes, noun);
  if (!list.length) return null;
  return (
    <ul className="flex flex-col gap-2" aria-label="Rule warnings">
      {list.map((w) => (
        <li key={`${w.kind}-${w.step}`} className={cn("flex gap-2.5 rounded-card border px-4 py-3 text-small", w.kind === "unreachable" ? "border-rejected-border bg-rejected-tint text-ink" : "border-waiting-border bg-waiting-tint text-ink")}>
          <AlertTriangle className={cn("mt-0.5 size-4 shrink-0", w.kind === "unreachable" ? "text-rejected" : "text-waiting")} aria-hidden />
          <span>{w.text}</span>
        </li>
      ))}
    </ul>
  );
}

/** What the steps on the right would have done to the last 30 days, next to what actually happened. */
export function ImpactPreview({ policy, nodes }: { policy: { actionTypeIds: string[]; appliesTo: string[] }; nodes: PolicyNode[] }) {
  const key = `${policy.actionTypeIds.join()}|${policy.appliesTo.join()}`;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const { would, actual } = useMemo(() => policyImpact(policy, nodes), [key, nodes]);
  const rows = [
    { label: "Decided automatically", now: would.automatic + would.safer, then: actual.automatic },
    { label: "Sent to people", now: would.people, then: actual.people },
    { label: "Blocked", now: would.blocked, then: actual.blocked },
  ];
  return (
    <section aria-label="Impact on the last 30 days">
      <h2 className="mb-2 text-label text-ink-secondary">Impact on the last 30 days</h2>
      <div className="rounded-card border border-border">
        <p className="border-b border-border px-4 py-3 text-body text-ink">
          Would have decided {formatCount(would.automatic + would.safer)} of {formatCount(would.total)} actions automatically, sent {formatCount(would.people)} to people, and blocked {formatCount(would.blocked)}.
        </p>
        <dl className="grid grid-cols-3 divide-x divide-border">
          {rows.map((r) => {
            const d = r.now - r.then;
            return (
              <div key={r.label} className="px-4 py-3">
                <dt className="text-small text-ink-secondary">{r.label}</dt>
                <dd className="tabular mt-1 text-title text-ink">{formatCount(r.now)}</dd>
                <dd className={cn("text-label", d === 0 ? "text-ink-secondary" : "text-ink")}>{d === 0 ? "Same as today" : `${d > 0 ? "+" : ""}${formatCount(d)} against today`}</dd>
              </div>
            );
          })}
        </dl>
      </div>
    </section>
  );
}

/** Pick a recent action or describe one, and see which step fires and why. Nothing is sent anywhere. */
export function PolicyTester({ policy, nodes }: { policy: { actionTypeIds: string[]; appliesTo: string[] }; nodes: PolicyNode[] }) {
  const key = `${policy.actionTypeIds.join()}|${policy.appliesTo.join()}`;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const recent = useMemo(() => [...policyPast(policy)].sort((a, b) => (b.decidedAt ?? "").localeCompare(a.decidedAt ?? "")).slice(0, 12), [key]);
  const fields = [...new Set(rulesOf(nodes).flatMap((r) => r.conditions.map((c) => c.field)))];
  const [mode, setMode] = useState<"recent" | "describe">("recent");
  const [pick, setPick] = useState(recent[0]?.id ?? "");
  const [described, setDescribed] = useState<Record<string, string>>({});
  const facts: Facts =
    mode === "recent"
      ? (() => {
          const row = recent.find((r) => r.id === pick);
          return row ? factsFor(row) : {};
        })()
      : Object.fromEntries(fields.map((f) => [f, described[f] === "" || described[f] == null ? undefined : conditionFields[f]?.kind === "text" ? described[f] : Number(described[f])]));
  const v = evaluate(nodes, facts);
  const tone = v.outcome === "route" ? "waiting" : v.outcome === "block" || v.outcome === "block_message" ? "rejected" : "approved";
  return (
    <section aria-label="Test the policy">
      <h2 className="mb-2 flex items-center gap-2 text-label text-ink-secondary">
        <FlaskConical className="size-3.5" aria-hidden />
        Test the policy
      </h2>
      <div className="flex flex-col gap-3 rounded-card border border-border p-4">
        <SegmentedControl
          label="What to test"
          value={mode}
          onValueChange={(m) => setMode(m as typeof mode)}
          options={[
            { value: "recent", label: "A recent action" },
            { value: "describe", label: "Describe one" },
          ]}
        />
        {mode === "recent" ? (
          <Select aria-label="Recent action" value={pick} onValueChange={setPick} options={recent.map((r) => ({ value: r.id, label: r.action.summary }))} />
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {fields.map((f) => (
              <label key={f} className="flex flex-col gap-1.5 text-small text-ink-secondary">
                {conditionFields[f]?.label ?? f}
                <Input
                  inputMode={conditionFields[f]?.kind === "text" ? undefined : "decimal"}
                  placeholder={conditionFields[f]?.kind === "money" ? "820.00" : conditionFields[f]?.kind === "years" ? "0.5" : ""}
                  value={described[f] ?? ""}
                  onChange={(e) => setDescribed({ ...described, [f]: e.target.value })}
                />
              </label>
            ))}
          </div>
        )}
        <div role="status" aria-live="polite" className={cn("rounded-card border px-4 py-3", tone === "waiting" ? "border-waiting-border bg-waiting-tint" : tone === "rejected" ? "border-rejected-border bg-rejected-tint" : "border-approved-border bg-approved-tint")}>
          <p className="text-body font-medium text-ink">{v.rule ? `Step ${v.rule.step} decides: ${v.text}.` : `${v.text}.`}</p>
          <ul className="mt-1 flex flex-col gap-0.5 text-small text-ink-secondary">
            {v.why.map((w) => (
              <li key={w}>{w.replace(/\.$/, "")}.</li>
            ))}
          </ul>
        </div>
        <p className="text-label text-ink-secondary">A test never reaches an agent or a system.</p>
      </div>
    </section>
  );
}
