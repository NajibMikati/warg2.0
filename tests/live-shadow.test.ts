import { afterEach, describe, expect, it } from "vitest";
import { shadowReport } from "@/lib/data";
import { setLiveData, type LiveData } from "@/lib/live";

const day = "2026-11-03";
const row = (agentId: string, wouldHave: string | undefined, type = "refund", amount = 100, at = `${day}T15:00:00Z`) => ({ wouldHave, decidedAt: at, action: { agentId, type, amount } });
const live = (records: unknown[]) => setLiveData({ records, actions: [], policies: [], people: [], agents: [] } as unknown as LiveData);

describe("the shadow report on real data", () => {
  afterEach(() => setLiveData(null));

  it("shows the demo's numbers only in the demo", () => {
    expect(shadowReport("2026-09-01", "2026-09-30").actions).toBeGreaterThan(0);
    live([]);
    expect(shadowReport("2026-09-01", "2026-09-30").actions).toBe(0);
  });
  it("counts the answer recorded at the time, and only watched actions", () => {
    live([row("agt_a", "approve"), row("agt_a", "safer"), row("agt_a", "send_to_person", "refund", 250), row("agt_b", "block", "discount", 40), row("agt_a", undefined)]);
    const r = shadowReport(day, day);
    expect(r).toMatchObject({ actions: 4, automatic: 2, people: 1, blocked: 1, held: 290 });
    expect(r.byAgent).toHaveLength(2);
  });
  it("holds no money for an action that moves none", () => {
    live([row("agt_a", "send_to_person", "access_grant", 999)]);
    expect(shadowReport(day, day)).toMatchObject({ people: 1, held: 0 });
  });
  it("keeps to the dates asked for", () => {
    live([row("agt_a", "approve", "refund", 1, "2026-10-01T15:00:00Z"), row("agt_a", "approve")]);
    expect(shadowReport(day, day).actions).toBe(1);
  });
});
