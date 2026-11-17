import { describe, expect, it } from "vitest";
import { cellValue, readCaseFile, SAMPLE_CSV, toApiCases } from "@/lib/case-file";
import { verdictFor } from "@/server/core/grade";

describe("reading a file of past cases", () => {
  it("reads the sample, and works out what is graded from the outcome columns", () => {
    const f = readCaseFile(SAMPLE_CSV, "cases.csv");
    expect(f.problems).toEqual([]);
    expect(f.fields).toEqual([{ name: "decision", kind: "exact" }, { name: "amount", kind: "amount", tolerance: 0 }]);
    expect(f.cases).toHaveLength(3);
    expect(f.cases[1]).toMatchObject({ ref: "ord_48214", ai: [{ action: "issue_refund", fields: { decision: "refund", amount: 128.5 } }] });
    expect(f.cases[2]!.outcome).toEqual({ fields: { decision: "deny" }, changed: "Refund reversed: the order was never returned" });
  });

  it("grades the sample with the same engine the server uses", () => {
    const f = readCaseFile(SAMPLE_CSV, "cases.csv");
    const v = verdictFor({ bar: 0.95, fields: f.fields }, f.cases);
    // Case two: the AI refunded $10.00 too much. Case three: the team refunded and was reversed.
    expect(v).toMatchObject({ graded: 3, aiRight: 2, teamRight: 2, aiCaughtTeam: 1, failures: [{ where: "issue_refund", cases: 1 }] });
  });

  it("reads money with signs and separators, yes and no, and leaves blanks out", () => {
    expect(cellValue("$1,204.50", "amount")).toBe(1204.5);
    expect(cellValue("1,204", "customer_name")).toBe("1,204");
    expect(cellValue("yes", "covered")).toBe(true);
    expect(cellValue("  ", "amount")).toBeUndefined();
  });

  it("keeps a row with no outcome as an open case", () => {
    const f = readCaseFile("id,ai_decision,outcome_decision\na,refund,refund\nb,refund,\n");
    expect(f.cases[1]!.outcome).toBeUndefined();
    expect(verdictFor({ bar: 0.9, fields: f.fields }, f.cases)).toMatchObject({ graded: 1, open: 1 });
  });

  it("says plainly what is wrong with a file, row by row", () => {
    expect(readCaseFile("id,team_decision\na,refund\n").problems.map((p) => p.message).join(" ")).toMatch(/No outcome_ columns.*No ai_ columns/);
    const dup = readCaseFile("id,ai_x,outcome_x\na,1,1\na,1,1\n");
    expect(dup.cases).toHaveLength(1);
    expect(dup.problems[0]).toMatchObject({ row: 3 });
    expect(readCaseFile("id,opened_at,ai_x,outcome_x\na,someday,1,1\n").problems[0]!.message).toMatch(/date/);
  });

  it("reads JSON in the API's own shape, and turns cases back into it", () => {
    const json = JSON.stringify({ cases: [{ id: "c1", ai: [{ action: "grant_access", fields: { role: "viewer" } }], outcome: { fields: { role: "viewer" } } }] });
    const f = readCaseFile(json, "cases.json");
    expect(f.fields).toEqual([{ name: "role", kind: "exact" }]);
    expect(toApiCases(f.cases)).toEqual([{ id: "c1", team: [], ai: [{ action: "grant_access", fields: { role: "viewer" } }], outcome: { fields: { role: "viewer" } } }]);
    expect(readCaseFile("{nope", "x.json").problems[0]!.message).toMatch(/not valid JSON/);
  });
});
