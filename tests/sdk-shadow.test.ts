import { beforeAll, describe, expect, it, vi } from "vitest";
import { createSession } from "@/server/admin";
import { Warg } from "@/packages/sdk/src";
import { dispatch, setup, type Setup } from "./helpers";

let s: Setup;
let person: Warg;
let agent: Warg;
const api: typeof fetch = (input, init) => dispatch(new Request(input as string, init));

beforeAll(async () => {
  s = await setup();
  const token = (await createSession(s.db, s.workspace, "usr_priya", "live")).token;
  person = new Warg({ apiKey: token, baseUrl: "http://warg.test", fetch: api });
  agent = new Warg({ apiKey: s.liveKey, baseUrl: "http://warg.test", fetch: api });
});

describe("the SDK, from nothing to a verdict", () => {
  let taskId: string;
  it("creates a task and imports past cases, in parts when there are many", async () => {
    taskId = (await person.tasks.create({ name: "Refunds", bar: 0.97, fields: [{ name: "amount", kind: "amount", tolerance: 0 }] })).id;
    const cases = Array.from({ length: 5200 }, (_, i) => ({ id: `o${i}`, ai: [{ action: "refund", fields: { amount: i % 500 ? 10 : 11 } }], outcome: { fields: { amount: 10 } } }));
    const out = await agent.tasks.importCases(taskId, cases);
    expect(out).toMatchObject({ imported: 5200, skipped: 0, verdict: { graded: 5200, verdict: "go" } });
  }, 60_000);

  it("shadows an agent's tools on a live case: writes captured and never run, reads run as today", async () => {
    await agent.tasks.importCases(taskId, [{ id: "live_1", team: [{ action: "refund", fields: { amount: 25 } }] }], { source: "live" });
    const caseId = (await person.tasks.retrieve(taskId)).cases.find((c) => c.external_id === "live_1")!.id;
    const issueRefund = vi.fn(async (args: { amount: number }) => ({ id: "re_real", amount: args.amount }));
    const lookupOrder = vi.fn(async (args: { order: string }) => ({ order: args.order, total: 25 }));
    const tools = agent.shadow(caseId, { lookupOrder, issueRefund }, { writes: ["issueRefund"], actions: { issueRefund: "refund" } });

    expect(await tools.lookupOrder({ order: "o1" })).toEqual({ order: "o1", total: 25 });
    const reply = await tools.issueRefund({ amount: 25 });
    expect(issueRefund).not.toHaveBeenCalled();
    expect(lookupOrder).toHaveBeenCalledOnce();
    expect(reply).toMatchObject({ status: "succeeded", amount: 25 });

    const after = await agent.cases.setOutcome(caseId, { fields: { amount: 25 } });
    expect(after.grade).toMatchObject({ status: "graded", ai: "right", team: "right" });
  });

  it("records a capture once when the network makes the SDK retry", async () => {
    await agent.tasks.importCases(taskId, [{ id: "live_2" }], { source: "live" });
    const caseId = (await person.tasks.retrieve(taskId)).cases.find((c) => c.external_id === "live_2")!.id;
    // The first attempt reaches Warg, then the answer is lost: the SDK retries with the same key.
    let lost = true;
    const flaky: typeof fetch = async (input, init) => {
      const res = await api(input, init);
      if (lost && String(input).endsWith("/actions")) {
        lost = false;
        throw new TypeError("network lost the answer");
      }
      return res;
    };
    const c = new Warg({ apiKey: s.liveKey, baseUrl: "http://warg.test", fetch: flaky, maxRetries: 2 });
    await c.cases.capture(caseId, { action: "refund", fields: { amount: 40 } });
    expect((await agent.cases.retrieve(caseId)).ai).toHaveLength(1);
  });

  it("refuses to shadow a tool that does not exist", () => {
    expect(() => agent.shadow("cas_x", { a: async () => 1 }, { writes: ["b" as "a"] })).toThrow(/Not a tool: b/);
  });
});
