import { describe, expect, it } from "vitest";
import { decide, type DecideInput, type DecidePolicy } from "@/server/core/decide";
import type { PolicyNode } from "@/lib/types";

const cond = (field: string, operator: "gt" | "lt" | "eq", value: string): PolicyNode => ({ id: Math.random().toString(), kind: "condition", field, operator, value });
const out = (outcome: "approve" | "safer" | "route" | "block" | "flag", target?: string): PolicyNode => ({ id: Math.random().toString(), kind: "outcome", outcome, target });
const policy = (nodes: PolicyNode[], name = "Refunds"): DecidePolicy => ({ id: `pol_${name}`, name, version: 3, nodes });

const maya = { id: "usr_maya", name: "Maya Chen", groups: ["Support leads"], authority: { refund: 200000 } };
const priya = { id: "usr_priya", name: "Priya Raman", groups: ["Controller"], authority: { refund: null } };
const base: DecideInput = { action: "refund", amount: 10000, agent: { status: "active", watch_only: false, limits: { refund: 50000 } }, policies: [], chain: [maya, priya] };
const run = (over: Partial<DecideInput>) => decide({ ...base, ...over });

describe("limits", () => {
  it("approves under the limit with no policy", () => expect(run({}).outcome).toBe("approve"));
  it("approves exactly at the limit", () => expect(run({ amount: 50000 }).outcome).toBe("approve"));
  it("sends one cent over the limit to a person", () => {
    const d = run({ amount: 50001 });
    expect(d.outcome).toBe("send_to_person");
    expect(d.reason).toBe("Over the $500.00 limit.");
    expect(d.to?.name).toBe("Maya Chen");
  });
  it("lets a policy approval through only up to the limit", () => {
    const d = run({ amount: 90000, policies: [policy([out("approve")])] });
    expect(d.outcome).toBe("send_to_person");
    expect(d.policy?.id).toBe("pol_Refunds");
  });
  it("does not let a limit soften a block", () => expect(run({ policies: [policy([out("block")])] }).outcome).toBe("block"));
});

describe("never approves when unsure", () => {
  it("sends to a person when nothing covers the action", () => {
    const d = run({ action: "customer_promise", amount: undefined, chain: [{ ...maya, authority: { customer_promise: null } }] });
    expect(d.outcome).toBe("send_to_person");
    expect(d.why[0]).toMatch(/No policy or limit/);
  });
  it("does not skip a step because its fact is missing", () => {
    // The first step could have blocked this. Without the fact, it cannot be ruled out.
    const d = run({ policies: [policy([cond("customer_tenure_years", "lt", "1"), out("block"), out("approve")])] });
    expect(d.outcome).toBe("send_to_person");
    expect(d.why[0]).toMatch(/Customer tenure/);
  });
  it("skips a step ruled out by a fact it does have, whatever else is missing", () => {
    const d = run({ amount: 10000, policies: [policy([cond("amount", "gt", "5000"), cond("customer_tenure_years", "lt", "1"), out("block"), out("approve")])] });
    expect(d.outcome).toBe("approve");
  });
  it("treats a number field given as words as missing", () => {
    expect(run({ metadata: { rate: "lots" }, policies: [policy([cond("rate", "gt", "20"), out("block"), out("approve")])] }).outcome).toBe("send_to_person");
  });
  it("does not let metadata replace the amount", () => {
    const d = run({ amount: 900000, metadata: { amount: 1 }, policies: [policy([cond("amount", "gt", "5000"), out("block")])] });
    expect(d.outcome).toBe("block");
  });
  it("sends a limit with no measure to a person", () => {
    const d = run({ action: "email_send", amount: undefined, agent: { ...base.agent, limits: { email_send: 1000 } }, chain: [{ ...maya, authority: { email_send: null } }] });
    expect(d.outcome).toBe("send_to_person");
  });
  it("blocks when no one has the authority to decide", () => {
    const d = run({ amount: 90000, chain: [{ ...maya, authority: { refund: 1000 } }] });
    expect(d.outcome).toBe("block");
    expect(d.reason).toBe("No one here can approve this.");
  });
  it("blocks a paused agent", () => expect(run({ agent: { ...base.agent, status: "paused" } }).outcome).toBe("block"));
});

describe("policies", () => {
  it("states dollars and compares against cents exactly", () => {
    const p = [policy([cond("amount", "gt", "500"), out("route", "Support leads")])];
    expect(run({ amount: 50000, policies: p }).outcome).toBe("approve");
    expect(run({ amount: 50001, policies: p, agent: { ...base.agent, limits: {} } }).outcome).toBe("send_to_person");
    expect(run({ amount: 30110, policies: [policy([cond("amount", "eq", "301.10"), out("block")])] }).outcome).toBe("block");
  });
  it("takes the first matching step", () => {
    const d = run({ policies: [policy([cond("amount", "gt", "50"), out("safer", "Store credit"), cond("amount", "gt", "60"), out("block")])] });
    expect(d.outcome).toBe("safer");
    expect(d.instead?.description).toBe("Store credit");
    expect(d.policy).toEqual({ id: "pol_Refunds", version: 3, step: 1 });
  });
  it("lets the strictest of several policies stand", () => {
    const d = run({ policies: [policy([out("approve")], "A"), policy([out("block")], "B"), policy([out("route", "Controller")], "C")] });
    expect(d.outcome).toBe("block");
    expect(d.policy?.id).toBe("pol_B");
  });
  it("routes to the named group, then up the chain past anyone without the authority", () => {
    const route = [policy([out("route", "Support leads")])];
    expect(run({ policies: route }).to?.name).toBe("Maya Chen");
    expect(run({ amount: 300000, policies: route }).to?.name).toBe("Priya Raman");
  });
  it("does not give a decision to someone with no authority for that action", () => {
    expect(run({ action: "access_grant", amount: undefined, policies: [policy([out("route", "Support leads")])] }).outcome).toBe("block");
  });
});

describe("watch only", () => {
  const watching = { ...base.agent, watch_only: true };
  it("lets everything through and keeps what it would have done", () => {
    const d = run({ agent: watching, policies: [policy([out("block")])] });
    expect(d.outcome).toBe("approve");
    expect(d.watch_only).toBe(true);
    expect(d.would_have?.outcome).toBe("block");
  });
  it("never reaches a person", () => {
    const d = run({ amount: 90000, agent: watching });
    expect(d.to).toBeUndefined();
    expect(d.would_have?.to?.name).toBe("Maya Chen");
  });
});
