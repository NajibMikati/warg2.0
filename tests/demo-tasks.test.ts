import { describe, expect, it } from "vitest";
import { demoImports, demoTrend, getDemoCase, listDemoCases, listDemoTasks } from "@/lib/tasks";

/** The demo's figures are computed by the real engine. These pin what the screens and the landing page rely on. */
describe("the demo's tasks", () => {
  const tasks = listDemoTasks();
  const byId = Object.fromEntries(tasks.map((t) => [t.id, t.verdict]));

  it("shows each kind of answer: go, nearly there, far off, and fix first", () => {
    expect(byId.tsk_refunds!.verdict).toBe("go");
    // Above the bar on what was seen, but not yet proven: a few hundred more cases would do it.
    expect(byId.tsk_access).toMatchObject({ verdict: "not_yet" });
    expect(byId.tsk_access!.rate).toBeGreaterThan(byId.tsk_access!.bar);
    expect(byId.tsk_access!.needed).toBeGreaterThan(0);
    expect(byId.tsk_invoices).toMatchObject({ verdict: "not_yet" });
    expect(byId.tsk_invoices!.needed).toBeGreaterThan(byId.tsk_access!.needed!);
    // Below the bar: more cases will not help, and the page says where it fails.
    expect(byId.tsk_claims).toMatchObject({ verdict: "not_yet", needed: null });
    expect(byId.tsk_claims!.failures[0]!.where).toBe("set_reserve");
  });

  it("finds team mistakes the AI got right, with the change that revealed them", () => {
    for (const t of tasks) expect(t.verdict.aiCaughtTeam).toBeGreaterThan(0);
    const changed = listDemoCases("tsk_refunds").filter((c) => c.outcome?.changed);
    expect(changed.length).toBeGreaterThan(0);
    expect(changed.every((c) => c.grade.status === "graded" && c.grade.team === "wrong")).toBe(true);
  });

  it("keeps open cases ungraded", () => {
    const open = listDemoCases().filter((c) => !c.outcome);
    expect(open.length).toBe(tasks.reduce((n, t) => n + t.verdict.open, 0));
    expect(open.every((c) => c.grade.status === "open")).toBe(true);
  });

  it("draws a weekly trend that ends at the verdict's own figure", () => {
    for (const t of tasks) {
      const trend = demoTrend(t.id);
      expect(trend.length).toBeGreaterThan(3);
      expect(trend.length).toBeLessThan(12);
      expect(trend.at(-1)!.graded).toBe(t.verdict.graded);
      expect(trend.at(-1)!.lower).toBeCloseTo(t.verdict.lower, 10);
    }
  });

  it("finds cases by id, and lists imports of past cases only", () => {
    expect(getDemoCase("cas_refunds_0001")?.taskId).toBe("tsk_refunds");
    expect(getDemoCase("nope")).toBeUndefined();
    expect(demoImports().find((i) => i.taskId === "tsk_refunds")!.cases).toBe(1240);
  });
});
