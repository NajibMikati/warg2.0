import { describe, expect, it } from "vitest";
import { fleet } from "@/server/core/fleet";
import { demoCases, demoTasks } from "@/lib/mock/tasks";
import { NOW } from "@/lib/clock";

const task = { id: "t1", name: "Refunds", bar: 0.9, fields: [{ name: "decision", kind: "exact" as const }], agent: "a1" };
const now = new Date("2026-10-18T12:00:00Z");
const llm = (model: string, at: string) => ({ action: "choose", fields: {}, kind: "llm" as const, model, cost: 0.01, at });
const write = (decision: string, answer: "captured" | "held" | "allowed") => ({ action: "decide", fields: { decision }, kind: "write" as const, answer });

describe("fleet", () => {
  it("counts work, accuracy beside the team, and versions per agent", () => {
    const cases = [
      { id: "c1", taskId: "t1", openedAt: "2026-10-10T10:00:00Z", team: [{ action: "decide", fields: { decision: "no" } }], ai: [llm("m1", "2026-10-10T10:00:05Z"), write("yes", "captured")], outcome: { fields: { decision: "yes" } } },
      { id: "c2", taskId: "t1", openedAt: "2026-10-18T11:00:00Z", team: [{ action: "decide", fields: { decision: "yes" } }], ai: [llm("m2", "2026-10-18T11:00:05Z"), write("no", "held")], outcome: { fields: { decision: "yes" } } },
      { id: "c3", taskId: "t1", openedAt: "2026-09-01T10:00:00Z", team: [], ai: [llm("m0", "2026-09-01T10:00:05Z")] },
    ];
    const [a] = fleet([task], cases, now, 14);
    expect(a!.cases).toBe(2);
    expect(a!.today).toBe(1);
    expect(a!.scored).toBe(2);
    expect(a!.right).toBe(1);
    expect(a!.teamRight).toBe(1);
    expect(a!.caught).toBe(1);
    expect(a!.captured).toBe(1);
    expect(a!.held).toBe(1);
    expect(a!.lastActive).toBe("2026-10-18T11:00:05Z");
    expect(a!.daily.reduce((n, x) => n + x, 0)).toBe(2);
    expect(a!.versions.map((v) => v.model)).toEqual(["m2", "m1"]);
    expect(a!.versions[1]).toMatchObject({ cases: 1, scored: 1, right: 1, teamRight: 0 });
  });

  it("finds two model versions on the demo's support agent", () => {
    const all = fleet(demoTasks.map((t) => ({ ...t, agent: t.agentId })), demoCases, NOW, 30);
    const support = all.find((a) => a.agent === "agt_support")!;
    expect(support.versions.map((v) => v.model)).toEqual(["claude-sonnet-4.5", "claude-sonnet-4"]);
    expect(support.lastActive).not.toBeNull();
  });
});
