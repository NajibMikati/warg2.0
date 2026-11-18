import { describe, expect, it } from "vitest";
import { casesNeeded, decisionOf, gradeCase, logGamma, lowerBound, verdictFor, type Case, type Task } from "@/server/core/grade";

const refunds: Task = { id: "tsk_refunds", name: "Refund requests", bar: 0.97, fields: [{ name: "decision", kind: "exact" }, { name: "amount", kind: "amount", tolerance: 0 }] };
const step = (action: string, fields: Case["team"][number]["fields"]) => ({ action, fields });
const refundCase = (team: number | "deny", ai: number | "deny", final: number | "deny", id = "cas_1"): Case => {
  const track = (v: number | "deny") => (v === "deny" ? [step("deny_refund", { decision: "deny" })] : [step("look_up_order", {}), step("issue_refund", { decision: "refund", amount: v })]);
  return { id, team: track(team), ai: track(ai), outcome: { fields: final === "deny" ? { decision: "deny" } : { decision: "refund", amount: final } } };
};

describe("grading one case", () => {
  it("leaves an open case ungraded", () => expect(gradeCase(refunds, { id: "c", team: [], ai: [] }).status).toBe("open"));

  it("grades both sides right when both match the outcome", () => {
    const g = gradeCase(refunds, refundCase(4200, 4200, 4200));
    expect(g).toMatchObject({ status: "graded", ai: "right", team: "right", aiMisses: [], teamMisses: [] });
  });

  it("grades against the outcome, not the team: a reversed refund counts against the team", () => {
    // The team refunded $42; the refund was later reversed. The AI denied it, and was right.
    const g = gradeCase(refunds, refundCase(4200, "deny", "deny"));
    expect(g).toMatchObject({ ai: "right", team: "wrong", teamMisses: ["decision", "amount"] });
  });

  it("says where the AI went wrong: the first step that set a wrong value", () => {
    const g = gradeCase(refunds, refundCase(4200, 4900, 4200));
    expect(g).toMatchObject({ ai: "wrong", aiMisses: ["amount"], where: "issue_refund" });
  });

  it("names the field the AI never set", () => {
    const c: Case = { id: "c", team: [], ai: [step("look_up_order", {})], outcome: { fields: { decision: "deny" } } };
    expect(gradeCase(refunds, c)).toMatchObject({ ai: "wrong", where: "missing decision" });
  });

  it("matches amounts within the field's tolerance only", () => {
    const loose: Task = { ...refunds, fields: [{ name: "amount", kind: "amount", tolerance: 100 }] };
    expect(gradeCase(loose, refundCase(4200, 4300, 4200))).toMatchObject({ ai: "right" });
    expect(gradeCase(loose, refundCase(4200, 4301, 4200))).toMatchObject({ ai: "wrong" });
  });

  it("does not let a text amount match a number", () => {
    const c: Case = { id: "c", team: [], ai: [step("issue_refund", { decision: "refund", amount: "4200" })], outcome: { fields: { decision: "refund", amount: 4200 } } };
    expect(gradeCase(refunds, c)).toMatchObject({ ai: "wrong", aiMisses: ["amount"] });
  });

  it("lets a later step override an earlier one", () => expect(decisionOf([step("a", { x: 1 }), step("b", { x: 2, y: true })])).toEqual({ x: 2, y: true }));
});

describe("the lowest supported rate", () => {
  it("is honest about small samples", () => {
    // The pivot's own example: 99.4% on 300 and on 30,000 cases are different claims.
    const small = lowerBound(298.2, 300, 0.97);
    const large = lowerBound(29_820, 30_000, 0.97);
    expect(small).toBeGreaterThan(0.96);
    expect(small).toBeLessThan(0.975);
    expect(large).toBeGreaterThan(0.991);
    expect(large).toBeLessThan(0.994);
  });
  it("is zero with no cases, and below the rate seen", () => {
    expect(lowerBound(0, 0, 0.97)).toBe(0);
    expect(lowerBound(10, 10, 0.97)).toBeLessThan(1);
    expect(lowerBound(0, 10, 0.97)).toBe(0);
    for (const n of [50, 500, 5000]) expect(lowerBound(0.98 * n, n, 0.97)).toBeLessThan(0.98);
  });
  it("matches log-gamma at known points", () => {
    expect(logGamma(1)).toBeCloseTo(0, 10);
    expect(logGamma(5)).toBeCloseTo(Math.log(24), 10);
    expect(logGamma(0.5)).toBeCloseTo(0.5 * Math.log(Math.PI), 10);
  });
  it("stays valid when the verdict is read after every case", () => {
    // A true rate exactly at the bar must not reach go more than 5% of the time, however often the verdict is read.
    // A fixed-sample interval read the same way said go in about 30% of runs.
    const bar = 0.97;
    const runs = 300;
    let falseGo = 0;
    for (let r = 0; r < runs; r++) {
      let seed = (r * 7919 + 1) >>> 0;
      const next = () => ((seed = (seed * 1664525 + 1013904223) >>> 0), seed / 4294967296);
      let right = 0;
      for (let n = 1; n <= 2000; n++) {
        if (next() < bar) right++;
        if (lowerBound(right, n, bar) >= bar) {
          falseGo++;
          break;
        }
      }
    }
    expect(falseGo / runs).toBeLessThanOrEqual(0.05);
  }, 60_000);
});

describe("cases needed", () => {
  it("is zero once the bar is cleared", () => expect(casesNeeded(29_900, 30_000, 0.99)).toBe(0));
  it("is null when the rate seen does not clear the bar: more cases will not help", () => expect(casesNeeded(95, 100, 0.97)).toBeNull());
  it("is the smallest number that gets there", () => {
    const n = casesNeeded(99, 100, 0.97)!;
    expect(n).toBeGreaterThan(0);
    const total = 100 + n;
    expect(lowerBound(0.99 * total, total, 0.97)).toBeGreaterThanOrEqual(0.97);
    expect(lowerBound(0.99 * (total - 1), total - 1, 0.97)).toBeLessThan(0.97);
  });
});

describe("the verdict", () => {
  const many = (n: number, make: (i: number) => Case) => Array.from({ length: n }, (_, i) => make(i));

  it("says go when the lowest supported rate clears the bar", () => {
    const cases = many(400, (i) => refundCase(4200, i < 2 ? 4900 : 4200, 4200, `c${i}`));
    const v = verdictFor(refunds, cases);
    expect(v).toMatchObject({ verdict: "go", graded: 400, aiRight: 398, needed: 0 });
    expect(v.lower).toBeGreaterThanOrEqual(0.97);
  });

  it("says not yet on too few cases, even when every one was right, and says how many more", () => {
    const v = verdictFor(refunds, many(20, (i) => refundCase(4200, 4200, 4200, `c${i}`)));
    expect(v.verdict).toBe("not_yet");
    expect(v.rate).toBe(1);
    expect(v.needed).toBeGreaterThan(0);
  });

  it("lists where the AI fails, most often first, and counts what it caught", () => {
    const cases = [
      ...many(3, (i) => refundCase(4200, 4900, 4200, `a${i}`)),
      { id: "b", team: [], ai: [step("look_up_order", {})], outcome: { fields: { decision: "deny" } } },
      refundCase(4200, "deny", "deny", "caught"),
      { id: "open", team: [], ai: [] },
    ];
    const v = verdictFor(refunds, cases);
    expect(v.failures).toEqual([{ where: "issue_refund", cases: 3 }, { where: "missing decision", cases: 1 }]);
    expect(v).toMatchObject({ graded: 5, open: 1, aiCaughtTeam: 1, verdict: "not_yet", needed: null });
  });
});
