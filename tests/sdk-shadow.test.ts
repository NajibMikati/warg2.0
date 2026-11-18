import { beforeAll, describe, expect, it, vi } from "vitest";
import { createSession } from "@/server/admin";
import { HoldNotApproved, Warg } from "@/packages/sdk/src";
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

  it("follows the ladder: a held write waits for a person and then runs, an allowed one runs at once", async () => {
    await agent.tasks.importCases(taskId, [{ id: "live_3" }, { id: "live_4" }], { source: "live" });
    const cases = (await person.tasks.retrieve(taskId)).cases;
    const [held, rejected] = ["live_3", "live_4"].map((x) => cases.find((c) => c.external_id === x)!.id);
    const issueRefund = vi.fn(async (args: { amount: number }) => ({ id: "re_real", amount: args.amount }));

    await person.tasks.setAutonomy(taskId, "approve");
    const tools = agent.shadow(held!, { issueRefund }, { writes: ["issueRefund"], holdTimeoutMs: 5000 });
    const pending = tools.issueRefund({ amount: 10 });
    // A person approves while the agent waits.
    await vi.waitFor(async () => expect((await person.holds.list(taskId)).data.some((h) => h.status === "pending")).toBe(true));
    const hold = (await person.holds.list(taskId)).data.find((h) => h.status === "pending")!;
    await person.holds.decide(hold.id, "approve");
    expect(await pending).toEqual({ id: "re_real", amount: 10 });
    expect(issueRefund).toHaveBeenCalledOnce();

    const other = agent.shadow(rejected!, { issueRefund }, { writes: ["issueRefund"], holdTimeoutMs: 5000 });
    const refused = other.issueRefund({ amount: 10 });
    await vi.waitFor(async () => expect((await person.holds.list(taskId)).data.some((h) => h.status === "pending")).toBe(true));
    const h2 = (await person.holds.list(taskId)).data.find((h) => h.status === "pending")!;
    await person.holds.decide(h2.id, "reject", "Not this one.");
    await expect(refused).rejects.toBeInstanceOf(HoldNotApproved);
    expect(issueRefund).toHaveBeenCalledOnce();

    await person.tasks.setAutonomy(taskId, "auto");
    await agent.tasks.importCases(taskId, [{ id: "live_5" }], { source: "live" });
    const free = (await person.tasks.retrieve(taskId)).cases.find((c) => c.external_id === "live_5")!.id;
    expect(await agent.shadow(free, { issueRefund }, { writes: ["issueRefund"] }).issueRefund({ amount: 10 })).toEqual({ id: "re_real", amount: 10 });
    expect(issueRefund).toHaveBeenCalledTimes(2);
  }, 30_000);
});
