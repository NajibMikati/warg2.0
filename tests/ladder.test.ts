import { describe, expect, it } from "vitest";
import { verdictFor, type Case, type Step, type Task } from "@/server/core/grade";
import { answer, earned, stepDown, underLimit, type Ladder } from "@/server/core/ladder";

const refunds: Task = { id: "tsk_refunds", name: "Refund requests", bar: 0.95, fields: [{ name: "decision", kind: "exact" }, { name: "amount", kind: "amount", tolerance: 0 }] };
const refund = (i: number, amount: number, aiRight: boolean): Case => ({
  id: `cas_${i}`,
  team: [{ action: "issue_refund", fields: { decision: "refund", amount } }],
  ai: [{ action: "issue_refund", fields: { decision: "refund", amount: aiRight ? amount : amount + 100 } }],
  outcome: { fields: { decision: "refund", amount } },
});
// Small refunds, all right; large refunds, often wrong. The whole workflow is not proven; the small ones are.
const cases = [...Array.from({ length: 400 }, (_, i) => refund(i, 5000 + i, true)), ...Array.from({ length: 60 }, (_, i) => refund(1000 + i, 90_000 + i, i % 3 !== 0))];
const limit = { field: "amount", max: 20_000 };
const whole = verdictFor(refunds, cases);
const under = verdictFor(refunds, cases.filter((c) => underLimit(limit, c.outcome)));

describe("what a level needs", () => {
  it("lets any workflow be shadowed, or sent to a person action by action", () => {
    const none = verdictFor(refunds, []);
    expect(earned("shadow", none).ok).toBe(true);
    expect(earned("approve", none).ok).toBe(true);
  });

  it("refuses On its own until the whole workflow is proven, and says why", () => {
    expect(whole.verdict).toBe("not_yet");
    expect(earned("auto", whole)).toEqual({ ok: false, reason: "Proven accuracy is below the target." });
  });

  it("allows Under a limit when the cases under it are proven, even if the rest are not", () => {
    expect(under.verdict).toBe("go");
    expect(earned("limit", whole, under).ok).toBe(true);
  });

  it("refuses a limit no scored case falls under", () => {
    const empty = verdictFor(refunds, cases.filter((c) => underLimit({ field: "amount", max: 10 }, c.outcome)));
    expect(earned("limit", whole, empty)).toEqual({ ok: false, reason: "No scored case is under that limit yet." });
  });
});

describe("answering one write", () => {
  const step = (amount?: unknown): Pick<Step, "fields"> => ({ fields: amount === undefined ? { decision: "refund" } : { decision: "refund", amount: amount as number } });
  it("captures in shadow, holds when every action is approved, allows on its own", () => {
    expect(answer({ level: "shadow" }, step(100))).toBe("captured");
    expect(answer({ level: "approve" }, step(100))).toBe("held");
    expect(answer({ level: "auto" }, step(100))).toBe("allowed");
  });

  it("allows at or under the limit and holds above it", () => {
    const l: Ladder = { level: "limit", limit };
    expect(answer(l, step(20_000))).toBe("allowed");
    expect(answer(l, step(20_001))).toBe("held");
  });

  it("holds for a person when it cannot tell: the field is missing, not a number, or not finite", () => {
    const l: Ladder = { level: "limit", limit };
    expect(answer(l, step())).toBe("held");
    expect(answer(l, step("200"))).toBe("held");
    expect(answer(l, step(Number.NaN))).toBe("held");
    expect(answer({ level: "limit" }, step(1))).toBe("held");
  });
});

describe("stepping down", () => {
  it("keeps a level the evidence still supports", () => expect(stepDown({ level: "limit", limit }, whole, under)).toBeNull());

  it("drops to Approve each, not to Shadow, when the evidence stops supporting it", () => {
    // The large refunds start counting under the limit: the cases under it are no longer proven.
    const wider = { field: "amount", max: 200_000 };
    const now = verdictFor(refunds, cases.filter((c) => underLimit(wider, c.outcome)));
    expect(stepDown({ level: "limit", limit: wider }, whole, now)).toEqual({ level: "approve", limit: wider });
    expect(stepDown({ level: "auto" }, whole)).toEqual({ level: "approve", limit: null });
  });
});
