import { beforeAll, describe, expect, it } from "vitest";
import { createSession } from "@/server/admin";
import { verdictFor, type Case } from "@/server/core/grade";
import { call, setup, type Setup } from "./helpers";

let s: Setup;
let priya: string;
let taskId: string;

const refund = (id: string, team: number, ai: number, final?: number) => ({
  id,
  team: [{ action: "look_up_order", fields: {} }, { action: "issue_refund", fields: { decision: "refund", amount: team } }],
  ai: [{ action: "look_up_order", fields: {} }, { action: "issue_refund", fields: { decision: "refund", amount: ai } }],
  ...(final === undefined ? {} : { outcome: { fields: { decision: "refund", amount: final } } }),
});
const body = async (res: Response) => (await res.json()) as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

beforeAll(async () => {
  s = await setup();
  priya = (await createSession(s.db, s.workspace, "usr_priya", "live")).token;
  const res = await call(priya, "POST", "/v1/tasks", { name: "Refund requests", bar: 0.97, fields: [{ name: "decision", kind: "exact" }, { name: "amount", kind: "amount", tolerance: 0 }] });
  expect(res.status).toBe(201);
  taskId = (await body(res)).id;
});

describe("tasks", () => {
  it("needs a person to create one, and refuses a bad bar or repeated fields", async () => {
    expect((await call(s.liveKey, "POST", "/v1/tasks", { name: "x", bar: 0.9, fields: [{ name: "a", kind: "exact" }] })).status).toBe(403);
    expect((await call(priya, "POST", "/v1/tasks", { name: "x", bar: 1, fields: [{ name: "a", kind: "exact" }] })).status).toBe(400);
    expect((await call(priya, "POST", "/v1/tasks", { name: "x", bar: 0.9, fields: [{ name: "a", kind: "exact" }, { name: "a", kind: "exact" }] })).status).toBe(400);
  });
});

describe("past cases", () => {
  it("imports closed cases and returns a verdict at once", async () => {
    const cases = [...Array.from({ length: 30 }, (_, i) => refund(`ord_${i}`, 4200, 4200, 4200)), refund("ord_wrong", 4200, 4900, 4200)];
    const res = await call(s.liveKey, "POST", `/v1/tasks/${taskId}/cases`, { cases });
    expect(res.status).toBe(201);
    const out = await body(res);
    expect(out).toMatchObject({ imported: 31, skipped: 0, verdict: { verdict: "not_yet", graded: 31, aiRight: 30, failures: [{ where: "issue_refund", cases: 1 }] } });
  });

  it("never imports the same case twice", async () => {
    const out = await body(await call(s.liveKey, "POST", `/v1/tasks/${taskId}/cases`, { cases: [refund("ord_0", 1, 1, 1)] }));
    expect(out).toMatchObject({ imported: 0, skipped: 1 });
  });

  it("refuses an import that is too long or malformed", async () => {
    expect((await call(s.liveKey, "POST", `/v1/tasks/${taskId}/cases`, { cases: [] })).status).toBe(400);
    expect((await call(s.liveKey, "POST", `/v1/tasks/${taskId}/cases`, { cases: [{ id: "x", ai: [{ action: "" }] }] })).status).toBe(400);
    expect((await call(s.liveKey, "POST", `/v1/tasks/tsk_nope/cases`, { cases: [refund("a", 1, 1)] })).status).toBe(404);
  });
});

describe("live cases", () => {
  let caseId: string;
  it("captures the AI's action, answers it, and sends it nowhere", async () => {
    await call(s.liveKey, "POST", `/v1/tasks/${taskId}/cases`, { source: "live", cases: [{ id: "ord_live", team: [{ action: "issue_refund", fields: { decision: "refund", amount: 2500 } }] }] });
    const task = await body(await call(priya, "GET", `/v1/tasks/${taskId}`));
    caseId = task.cases.find((c: { external_id: string }) => c.external_id === "ord_live").id;
    const actionsBefore = Number((await s.db.query<{ n: number }>("SELECT count(*)::int AS n FROM actions")).rows[0]!.n);

    const res = await call(s.liveKey, "POST", `/v1/cases/${caseId}/actions`, { action: "issue_refund", fields: { decision: "refund", amount: 2500 } });
    expect(res.status).toBe(201);
    const out = await body(res);
    expect(out).toMatchObject({ captured: true, sent: false, step: 1, reply: { status: "succeeded", amount: 2500 } });
    // The same call gives the same reply, so a retry does not look like a second refund to the AI.
    expect(out.reply.id).toMatch(/^issue_refund_[0-9a-f]{16}$/);
    // Nothing became a 2.0 action, and the capture is on the record.
    expect(Number((await s.db.query<{ n: number }>("SELECT count(*)::int AS n FROM actions")).rows[0]!.n)).toBe(actionsBefore);
    const { rows } = await s.db.query<{ type: string }>("SELECT type FROM record_events ORDER BY seq DESC LIMIT 1");
    expect(rows[0]!.type).toBe("case.action_captured");
  });

  it("records a retried capture once, and answers it the same way", async () => {
    const send = () => call(s.liveKey, "POST", `/v1/cases/${caseId}/actions`, { action: "notify_customer", fields: { channel: "email" }, key: "attempt-1" });
    const first = await body(await send());
    const again = await body(await send());
    expect(again).toMatchObject({ step: first.step, replayed: true, reply: first.reply });
    const c = await body(await call(priya, "GET", `/v1/cases/${caseId}`));
    expect(c.ai.filter((x: { action: string }) => x.action === "notify_customer")).toHaveLength(1);
  });

  it("stays open until its outcome is known", async () => {
    expect((await body(await call(priya, "GET", `/v1/cases/${caseId}`))).grade).toEqual({ status: "open" });
  });

  it("is graded when the outcome arrives, and a reversal flips the grade", async () => {
    const first = await body(await call(s.liveKey, "POST", `/v1/cases/${caseId}/outcome`, { fields: { decision: "refund", amount: 2500 } }));
    expect(first.grade).toMatchObject({ status: "graded", ai: "right", team: "right" });
    const reversed = await body(await call(s.liveKey, "POST", `/v1/cases/${caseId}/outcome`, { fields: { decision: "deny" }, changed: "Refund reversed: order was never returned" }));
    expect(reversed.grade).toMatchObject({ ai: "wrong", team: "wrong" });
    const { rows } = await s.db.query<{ payload: { before: unknown; after: unknown } }>("SELECT payload FROM record_events WHERE type = 'case.outcome' ORDER BY seq DESC LIMIT 1");
    expect(rows[0]!.payload).toMatchObject({ before: { ai: "right" }, after: { ai: "wrong" } });
  });
});

describe("isolation", () => {
  it("keeps live and test apart", async () => {
    const test = (await createSession(s.db, s.workspace, "usr_priya", "test")).token;
    expect((await call(test, "GET", `/v1/tasks/${taskId}`)).status).toBe(404);
    expect((await body(await call(test, "GET", "/v1/tasks"))).data).toEqual([]);
  });
  it("lists tasks with their verdicts", async () => {
    const out = await body(await call(s.liveKey, "GET", "/v1/tasks"));
    expect(out.data[0]).toMatchObject({ id: taskId, bar: 0.97, verdict: { verdict: "not_yet" } });
  });
});

describe("stored grades", () => {
  it("always match the engine run over the raw tracks", async () => {
    const api = await body(await call(priya, "GET", `/v1/tasks/${taskId}`));
    const { rows } = await s.db.query<{ id: string; team: Case["team"]; ai: Case["ai"]; outcome: Case["outcome"] | null }>("SELECT id, team, ai, outcome FROM cases WHERE task_id = $1", [taskId]);
    const fresh = verdictFor({ bar: 0.97, fields: [{ name: "decision", kind: "exact" }, { name: "amount", kind: "amount", tolerance: 0 }] }, rows.map((r) => ({ ...r, outcome: r.outcome ?? undefined })));
    expect(api.verdict).toEqual(fresh);
  });

  it("answers a verdict over five thousand cases quickly, without reading their tracks", async () => {
    const big = (await body(await call(priya, "POST", "/v1/tasks", { name: "Bulk", bar: 0.97, fields: [{ name: "decision", kind: "exact" }, { name: "amount", kind: "amount", tolerance: 0 }] }))).id;
    const cases = Array.from({ length: 5000 }, (_, i) => refund(`bulk_${i}`, 100, i % 400 === 0 ? 200 : 100, 100));
    expect((await call(s.liveKey, "POST", `/v1/tasks/${big}/cases`, { cases })).status).toBe(201);
    const t0 = performance.now();
    const v = (await body(await call(priya, "GET", `/v1/tasks/${big}`))).verdict;
    const ms = performance.now() - t0;
    expect(v).toMatchObject({ graded: 5000, aiRight: 4987, failures: [{ where: "issue_refund", cases: 13 }] });
    // The in-memory Postgres in tests is far slower than Neon; this guards against reading every case again.
    expect(ms).toBeLessThan(1500);
  }, 60_000);
});

describe("the team's own work, logged in Warg", () => {
  it("records a person's decision as the team track, regrades, and refuses keys and unknown fields", async () => {
    await call(s.liveKey, "POST", `/v1/tasks/${taskId}/cases`, { source: "live", cases: [{ id: "ord_logged", ai: [{ action: "issue_refund", fields: { decision: "refund", amount: 3000 } }] }] });
    const caseId = (await body(await call(priya, "GET", `/v1/tasks/${taskId}`))).cases.find((c: { external_id: string }) => c.external_id === "ord_logged").id;
    expect((await call(s.liveKey, "POST", `/v1/cases/${caseId}/team`, { fields: { decision: "refund" } })).status).toBe(403);
    expect((await call(priya, "POST", `/v1/cases/${caseId}/team`, { fields: { colour: "red" } })).status).toBe(400);
    const logged = await body(await call(priya, "POST", `/v1/cases/${caseId}/team`, { fields: { decision: "refund", amount: 2500 }, note: "Partial refund: item kept." }));
    expect(logged.team).toEqual([expect.objectContaining({ action: "decide", fields: { decision: "refund", amount: 2500 }, by: "usr_priya", note: "Partial refund: item kept." })]);
    // A person reviews the outcome: the team was right, the agent was not.
    const graded = await body(await call(priya, "POST", `/v1/cases/${caseId}/outcome`, { fields: { decision: "refund", amount: 2500 } }));
    expect(graded.grade).toMatchObject({ status: "graded", team: "right", ai: "wrong" });
  });
});
