import { describe, expect, it } from "vitest";
import type { Step, Task } from "@/server/core/grade";
import { builderNote, dataset, learn, sentence } from "@/server/core/learn";
import { runReport, statusOf } from "@/server/core/run";

const task: Task = { id: "t", name: "Refunds", bar: 0.9, fields: [{ name: "decision", kind: "exact" }, { name: "amount", kind: "amount", tolerance: 0 }] };
const at = (h: number) => new Date(Date.parse("2026-10-15T00:00:00Z") + h * 3_600_000).toISOString();
const c = (id: string, opened: number, team: number, ai: number | "deny", final?: number, closed?: number) => ({
  id,
  ref: id.toUpperCase(),
  openedAt: at(opened),
  closedAt: closed === undefined ? undefined : at(closed),
  team: [{ action: "issue_refund", fields: { decision: "refund", amount: team } }],
  ai: [ai === "deny" ? { action: "deny_refund", fields: { decision: "deny" } } : { action: "issue_refund", fields: { decision: "refund", amount: ai } }] as Step[],
  outcome: final === undefined ? undefined : { fields: { decision: "refund", amount: final } },
});

describe("a shadow run", () => {
  const run = { startsAt: at(0), endsAt: at(72) };
  const cases = [c("a", 2, 100, 100, 100, 10), c("b", 30, 100, 150, 100, 40), c("c", 50, 100, 100, 100, 80), c("d", 60, 100, 100), c("e", 90, 1, 1, 1, 95), c("f", -5, 1, 1, 1, 1)];

  it("is scheduled, running, then done", () => {
    expect(statusOf(run, new Date(at(-1)))).toBe("scheduled");
    expect(statusOf(run, new Date(at(1)))).toBe("running");
    expect(statusOf(run, new Date(at(72)))).toBe("done");
  });

  it("reads only cases opened in its window, and outcomes known by now", () => {
    const r = runReport(task, run, cases, new Date(at(55)));
    expect(r).toMatchObject({ status: "running", day: 3, days: 3, cases: 3 });
    // c closes at hour 80, after now: still open in this report.
    expect(r.verdict).toMatchObject({ graded: 2, aiRight: 1, open: 1 });
    expect(r.byDay.map((d) => d.opened)).toEqual([1, 1, 1]);
    expect(r.disagreements).toEqual(["b"]);
  });

  it("feeds every event up to now, newest first, and nothing after", () => {
    const r = runReport(task, run, cases, new Date(at(55)));
    expect(r.feed.every((e) => e.at <= at(55))).toBe(true);
    expect(r.feed[0]!.at >= r.feed.at(-1)!.at).toBe(true);
    expect(r.feed.filter((e) => e.kind === "outcome").map((e) => e.caseId).sort()).toEqual(["a", "b"]);
    const done = runReport(task, run, cases, new Date(at(100)));
    expect(done).toMatchObject({ status: "done", cases: 4, progress: 1 });
  });
});

describe("what Warg learns", () => {
  const cases = [c("a", 0, 100, 150, 100, 1), c("b", 0, 200, 260, 200, 1), c("c", 0, 100, "deny", 100, 1), c("d", 0, 50, 50, 50, 1), c("e", 0, 70, 80, 80, 1)];
  const l = learn(task, cases);

  it("learns only from cases where the outcome shows the team was right and the agent was not", () => {
    expect(l).toMatchObject({ teachable: 3, teamCaught: 1, datasets: { team: 4, corrections: 3 } });
  });

  it("states how the agent differs, in words a person reads", () => {
    const amount = l.differences.find((d) => d.field === "amount" && d.step === "issue_refund")!;
    expect(amount).toMatchObject({ cases: 2, higher: 2, lower: 0, meanGap: 55 });
    expect(sentence(amount, task.fields)).toBe("Amount at issue refund: the agent's is higher than your team's by $1 on average (2 cases).");
    const decision = l.differences.find((d) => d.field === "decision")!;
    expect(sentence(decision, task.fields)).toBe("Decision at deny refund: where your team chose refund, the agent chose deny (1 case).");
    expect(builderNote("Refunds", l, task.fields)).toMatch(/^Refunds: what the agent does differently from the team, on 3 scored cases/);
  });

  it("exports the team's correct work, and the agent's errors beside the team's fix, never a wrong example", () => {
    const team = dataset(task, cases, "team");
    expect(team.map((r) => r.case)).toEqual(["A", "B", "C", "D"]);
    const fixes = dataset(task, cases, "corrections");
    expect(fixes).toHaveLength(3);
    expect(fixes[0]).toMatchObject({ kind: "correction", case: "A", first_error: "issue_refund", corrected: [{ action: "issue_refund", fields: { amount: 100 } }] });
  });
});
