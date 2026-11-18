import { beforeAll, describe, expect, it } from "vitest";
import { createSession } from "@/server/admin";
import { call, setup, type Setup } from "./helpers";

let s: Setup;
let priya: string;
let taskId: string;
const body = async (res: Response) => (await res.json()) as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const ago = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString();
const refund = (id: string, opened: number, team: number, ai: number, final?: number) => ({
  id,
  opened_at: ago(opened),
  ...(final === undefined ? {} : { closed_at: ago(opened - 2) }),
  team: [{ action: "issue_refund", fields: { decision: "refund", amount: team } }],
  ai: [{ action: "issue_refund", fields: { decision: "refund", amount: ai } }],
  ...(final === undefined ? {} : { outcome: { fields: { decision: "refund", amount: final } } }),
});

beforeAll(async () => {
  s = await setup();
  priya = (await createSession(s.db, s.workspace, "usr_priya", "live")).token;
  taskId = (await body(await call(priya, "POST", "/v1/tasks", { name: "Refunds", bar: 0.9, fields: [{ name: "decision", kind: "exact" }, { name: "amount", kind: "amount", tolerance: 0 }] }))).id;
  // Last month: right, and one the agent overpaid. This week: three cases, one still open.
  await call(s.liveKey, "POST", `/v1/tasks/${taskId}/cases`, { cases: [refund("old_1", 500, 100, 100, 100), refund("old_2", 500, 200, 260, 200)] });
});

describe("shadow runs", () => {
  let runId: string;
  it("starts a three-day run by default, from now, and only a person can", async () => {
    expect((await call(s.liveKey, "POST", `/v1/tasks/${taskId}/runs`, {})).status).toBe(403);
    expect((await call(priya, "POST", `/v1/tasks/${taskId}/runs`, { days: 30 })).status).toBe(400);
    const res = await call(priya, "POST", `/v1/tasks/${taskId}/runs`, { starts_at: ago(1) });
    expect(res.status).toBe(201);
    const run = await body(res);
    runId = run.id;
    expect(run).toMatchObject({ name: "3-day shadow run", report: { status: "running", day: 1, days: 3, cases: 0 } });
  });

  it("reports on the cases opened inside its window only, with a feed of what happened", async () => {
    await call(s.liveKey, "POST", `/v1/tasks/${taskId}/cases`, { source: "live", cases: [{ ...refund("new_1", 0.5, 100, 100), opened_at: new Date().toISOString() }] });
    const caseId = (await body(await call(priya, "GET", `/v1/tasks/${taskId}`))).cases.find((c: { external_id: string }) => c.external_id === "new_1").id;
    await call(s.liveKey, "POST", `/v1/cases/${caseId}/actions`, { action: "issue_refund", fields: { amount: 100 } });
    const run = await body(await call(priya, "GET", `/v1/runs/${runId}`));
    expect(run.report).toMatchObject({ cases: 1, verdict: { graded: 0, open: 1 } });
    expect(run.report.feed.map((e: { kind: string }) => e.kind)).toEqual(expect.arrayContaining(["opened", "agent_step"]));
    expect((await body(await call(s.liveKey, "GET", `/v1/tasks/${taskId}/runs`))).data).toHaveLength(1);
  });
});

describe("what Warg learned", () => {
  it("says how the agent differs from the team, with a note for its builder", async () => {
    const l = await body(await call(priya, "GET", `/v1/tasks/${taskId}/learned`));
    expect(l).toMatchObject({ teachable: 1, datasets: { team: 2, corrections: 1 } });
    expect(l.differences[0].sentence).toBe("At issue refund, the agent's amount is higher than your team's by $1 on average (1 case).");
    expect(l.note).toMatch(/Examples: /);
  });

  it("exports outcome-checked cases as JSON lines, and puts the export on the record", async () => {
    const res = await call(s.liveKey, "GET", `/v1/tasks/${taskId}/dataset?kind=corrections`);
    expect(res.headers.get("content-type")).toMatch(/ndjson/);
    const lines = (await res.text()).trim().split("\n").map((l) => JSON.parse(l));
    expect(lines).toEqual([expect.objectContaining({ kind: "correction", case: "old_2", corrected: [{ action: "issue_refund", fields: { decision: "refund", amount: 200 } }] })]);
    expect((await call(s.liveKey, "GET", `/v1/tasks/${taskId}/dataset?kind=all`)).status).toBe(400);
    const events = await body(await call(s.liveKey, "GET", "/v1/record/events?limit=100"));
    expect(events.data.some((e: { type: string }) => e.type === "dataset.exported")).toBe(true);
  });
});

describe("from the SDK", () => {
  it("starts and reads runs, reads what was learned, and downloads a dataset", async () => {
    const { Warg } = await import("@/packages/sdk/src");
    const { dispatch } = await import("./helpers");
    const api: typeof fetch = (input, init) => dispatch(new Request(input as string, init));
    const person = new Warg({ apiKey: priya, baseUrl: "http://warg.test", fetch: api });
    const agent = new Warg({ apiKey: s.liveKey, baseUrl: "http://warg.test", fetch: api });
    const run = await person.runs.create(taskId, { days: 7, name: "A week" });
    expect(run).toMatchObject({ name: "A week", report: { days: 7, status: "running" } });
    expect((await agent.runs.retrieve(run.id)).id).toBe(run.id);
    expect((await agent.learned.retrieve(taskId)).teachable).toBe(1);
    expect(await agent.learned.dataset(taskId, "team")).toHaveLength(2);
  });
});

describe("monitoring", () => {
  it("counts cases, accuracy, model calls, cost and latency by day, across workflows", async () => {
    const id = (await body(await call(priya, "GET", `/v1/tasks/${taskId}`))).cases.find((c: { external_id: string }) => c.external_id === "new_1").id;
    await call(s.liveKey, "POST", `/v1/cases/${id}/actions`, { action: "decide", kind: "llm", model: "m", tokens: { in: 100, out: 20 }, cost: 0.002, ms: 900 });
    const m = await body(await call(s.liveKey, "GET", "/v1/metrics?days=7"));
    expect(m.days).toHaveLength(7);
    expect(m.totals).toMatchObject({ cases: 1, modelCalls: 1, tokens: 120, cost: 0.002 });
    expect(m.workflows[0]).toMatchObject({ id: taskId, cases: 1 });
    expect((await call(s.liveKey, "GET", "/v1/metrics?days=500")).status).toBe(400);
  });
});
