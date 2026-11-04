import { afterEach, describe, expect, it } from "vitest";
import { customerOpenItems, customerSummary, customerTotal, getCustomer, getCustomerTimeline, listCommitments, listCustomers, listDataAccess, listReconciliations } from "@/lib/data";
import { setLiveData, type LiveData } from "@/lib/live";

const row = (id: string, customerId: string | undefined, type: string, amount: number, status: string, agentId = "agt_a") => ({
  id, actionId: `act_${id}`, status, customerId, decidedAt: new Date().toISOString(), hash: "", policyId: "", policyVersion: 0,
  timeline: [{ id: `evt_${id}`, at: `2026-11-0${id}T10:00:00Z`, type: "decision", actor: { kind: "system", name: "Warg" }, text: `event ${id}` }],
  action: { id: `act_${id}`, agentId, type, amount, summary: `summary ${id}`, requestedAt: `2026-11-0${id}T09:00:00Z` },
});
const live = (records: unknown[], actions: unknown[] = []) => setLiveData({ records, actions, policies: [], people: [], agents: [] } as unknown as LiveData);

describe("customers on real data", () => {
  afterEach(() => setLiveData(null));

  it("shows the demo's customers only in the demo", () => {
    expect(listCustomers().length).toBeGreaterThan(0);
    live([]);
    expect(listCustomers()).toEqual([]);
    expect(customerTotal()).toBe(0);
    expect(getCustomer("cus_7HX2Q")).toBeUndefined();
  });
  it("counts each customer from the record, and only money that was approved", () => {
    live([row("1", "cus_a", "refund", 100, "approved"), row("2", "cus_a", "store_credit", 40, "approved_with_changes", "agt_b"), row("3", "cus_a", "refund", 900, "rejected"), row("4", "cus_a", "discount", 500, "approved"), row("5", undefined, "refund", 7, "approved")]);
    const c = getCustomer("cus_a")!;
    expect(listCustomers()).toHaveLength(1);
    expect(c.moneyToCustomer).toMatchObject({ lifetime: 140, refunds: 100, credits: 40, goodwill: 0 });
    expect(c.agentIds).toEqual(["agt_a", "agt_b"]);
    expect(c.since).toBe("2026-11-01T09:00:00Z");
    expect(c.lastAction?.summary).toBe("summary 4");
  });
  it("includes a customer known only from an action still waiting", () => {
    live([], [{ id: "act_w", customerId: "cus_w", agentId: "agt_a", summary: "waiting", requestedAt: "2026-11-02T09:00:00Z" }]);
    expect(getCustomer("cus_w")?.lastAction?.summary).toBe("waiting");
    expect(customerOpenItems("cus_w").total).toBe(1);
    expect(customerSummary("cus_w")).toContain("One action waits in Approvals.");
  });
  it("orders a customer's timeline newest first, and never mixes in the demo", () => {
    live([row("1", "cus_a", "refund", 1, "approved"), row("2", "cus_a", "refund", 1, "approved"), row("3", "cus_b", "refund", 1, "approved")]);
    expect(getCustomerTimeline("cus_a").map((e) => e.id)).toEqual(["evt_2", "evt_1"]);
    expect(listCommitments("cus_7HX2Q")).toEqual([]);
    expect(listDataAccess("cus_7HX2Q")).toEqual([]);
    expect(listReconciliations("cus_7HX2Q")).toEqual([]);
  });
});
