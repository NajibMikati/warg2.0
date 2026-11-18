import { beforeAll, describe, expect, it } from "vitest";
import { createSession } from "@/server/admin";
import { call, setup, type Setup } from "./helpers";

let s: Setup;
let priya: string;
let taskId: string;
const body = async (res: Response) => (await res.json()) as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

const refund = (id: string, amount: number, aiAmount = amount, open = false) => ({
  id,
  team: [{ action: "issue_refund", fields: { decision: "refund", amount } }],
  ai: open ? [] : [{ action: "issue_refund", fields: { decision: "refund", amount: aiAmount } }],
  ...(open ? {} : { outcome: { fields: { decision: "refund", amount } } }),
});

/** A live case, open, for the agent to act on. */
async function liveCase(external: string) {
  await call(s.liveKey, "POST", `/v1/tasks/${taskId}/cases`, { source: "live", cases: [refund(external, 1000, 1000, true)] });
  const task = await body(await call(priya, "GET", `/v1/tasks/${taskId}`));
  return task.cases.find((c: { external_id: string }) => c.external_id === external).id as string;
}
const act = (caseId: string, amount: number, key?: string) => call(s.liveKey, "POST", `/v1/cases/${caseId}/actions`, { action: "issue_refund", fields: { decision: "refund", amount }, ...(key ? { key } : {}) });

beforeAll(async () => {
  s = await setup();
  priya = (await createSession(s.db, s.workspace, "usr_priya", "live")).token;
  taskId = (await body(await call(priya, "POST", "/v1/tasks", { name: "Refund requests", bar: 0.95, fields: [{ name: "decision", kind: "exact" }, { name: "amount", kind: "amount", tolerance: 0 }] }))).id;
  // Small refunds right every time; large ones wrong one time in three. The whole is not proven; under $200 is.
  const small = Array.from({ length: 300 }, (_, i) => refund(`s_${i}`, 5000 + i));
  const large = Array.from({ length: 60 }, (_, i) => refund(`l_${i}`, 90_000 + i, i % 3 ? 90_000 + i : 1));
  expect((await call(s.liveKey, "POST", `/v1/tasks/${taskId}/cases`, { cases: [...small, ...large] })).status).toBe(201);
});

describe("the ladder", () => {
  it("starts every workflow in shadow, where writes are captured and never sent", async () => {
    const task = await body(await call(priya, "GET", `/v1/tasks/${taskId}`));
    expect(task.autonomy).toMatchObject({ level: "shadow", limit: null });
    const out = await body(await act(await liveCase("ord_shadow"), 1000));
    expect(out).toMatchObject({ answer: "captured", captured: true, sent: false, reply: { status: "succeeded" } });
  });

  it("needs a person to move it, and refuses levels the evidence does not support, saying why", async () => {
    expect((await call(s.liveKey, "POST", `/v1/tasks/${taskId}/autonomy`, { level: "approve" })).status).toBe(403);
    const auto = await call(priya, "POST", `/v1/tasks/${taskId}/autonomy`, { level: "auto" });
    expect(auto.status).toBe(409);
    expect((await body(auto)).error).toMatchObject({ code: "not_earned", message: "Proven accuracy is below the target." });
    expect((await call(priya, "POST", `/v1/tasks/${taskId}/autonomy`, { level: "limit" })).status).toBe(400);
    expect((await call(priya, "POST", `/v1/tasks/${taskId}/autonomy`, { level: "limit", limit: { field: "colour", max: 1 } })).status).toBe(400);
    expect((await call(priya, "POST", `/v1/tasks/${taskId}/autonomy`, { level: "limit", limit: { field: "amount", max: 100_000 } })).status).toBe(409);
  });

  it("holds every write for a person at Approve each, and the agent reads the decision", async () => {
    expect((await call(priya, "POST", `/v1/tasks/${taskId}/autonomy`, { level: "approve" })).status).toBe(200);
    const out = await body(await act(await liveCase("ord_held"), 1000, "k1"));
    expect(out).toMatchObject({ answer: "held", captured: false, sent: false, hold: { status: "pending", action: "issue_refund" } });
    // A retry is the same hold, not a second one.
    const again = await body(await act((out as { case_id: string }).case_id, 1000, "k1"));
    expect(again).toMatchObject({ replayed: true, hold: { id: out.hold.id } });
    const waiting = await body(await call(priya, "GET", `/v1/tasks/${taskId}/holds`));
    expect(waiting.data.filter((h: { status: string }) => h.status === "pending")).toHaveLength(1);
    expect((await call(s.liveKey, "POST", `/v1/holds/${out.hold.id}/decide`, { decision: "approve" })).status).toBe(403);
    expect(await body(await call(priya, "POST", `/v1/holds/${out.hold.id}/decide`, { decision: "approve", reason: "Checked the order." }))).toMatchObject({ status: "approved", decided_by: "usr_priya" });
    expect((await call(priya, "POST", `/v1/holds/${out.hold.id}/decide`, { decision: "reject" })).status).toBe(409);
    expect(await body(await call(s.liveKey, "GET", `/v1/holds/${out.hold.id}`))).toMatchObject({ status: "approved" });
  });

  it("allows writes under a proven limit and holds the rest", async () => {
    const res = await call(priya, "POST", `/v1/tasks/${taskId}/autonomy`, { level: "limit", limit: { field: "amount", max: 20_000 } });
    expect(res.status).toBe(200);
    const task = await body(res);
    expect(task.autonomy).toMatchObject({ level: "limit", limit: { field: "amount", max: 20_000 }, changed_by: "usr_priya", under_limit: { verdict: "go" } });
    const id = await liveCase("ord_limit");
    expect(await body(await act(id, 15_000))).toMatchObject({ answer: "allowed", sent: false });
    expect(await body(await act(id, 25_000))).toMatchObject({ answer: "held" });
  });

  it("steps down to Approve each on its own when new outcomes stop supporting the level", async () => {
    // Twenty wrong small refunds arrive: the cases under the limit are no longer proven.
    const wrong = Array.from({ length: 20 }, (_, i) => refund(`w_${i}`, 6000 + i, 1));
    await call(s.liveKey, "POST", `/v1/tasks/${taskId}/cases`, { cases: wrong });
    const task = await body(await call(priya, "GET", `/v1/tasks/${taskId}`));
    expect(task.autonomy).toMatchObject({ level: "approve", changed_by: "warg" });
    const events = await body(await call(s.liveKey, "GET", "/v1/record/events?limit=100"));
    const down = events.data.find((e: { type: string }) => e.type === "autonomy.stepped_down");
    expect(down.payload).toMatchObject({ from: "limit", to: "approve", reason: "Proven accuracy on the cases under that limit is below the target." });
  });

  it("always lets a person move a workflow down", async () => {
    expect(await body(await call(priya, "POST", `/v1/tasks/${taskId}/autonomy`, { level: "shadow" }))).toMatchObject({ autonomy: { level: "shadow" } });
  });
});
