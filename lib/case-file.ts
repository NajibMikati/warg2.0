/**
 * Reads a file of past cases, CSV or JSON, into tasks and cases, and works out what the task is graded on from the file
 * itself, so a first verdict needs no code and no field names typed by hand. Pure: the browser previews a verdict from
 * it before anything is sent, and the same reading is what gets imported.
 *
 * A CSV has one row per case and one column per field and side:
 *
 *   id, team_decision, team_amount, ai_decision, ai_amount, outcome_decision, outcome_amount
 *
 * Columns starting `team_` are the team's answer, `ai_` the AI's, and `outcome_` (or `final_`) what really happened.
 * The fields that have an outcome are the ones graded. Optional: `opened_at`, `closed_at`, `team_step` and `ai_step`
 * (the step that set the answer, such as issue_refund), and `changed` (why the outcome differs from the first answer).
 * A row with no outcome is a case still open. A JSON file holds `{ "cases": [...] }` in the API's own shape.
 */
import { parseCsv } from "./replay-file";
import type { Case, GradeField, Step, Value } from "@/server/core/grade";

export type FileCase = Case & { ref: string; openedAt?: string; closedAt?: string };
export type FileProblem = { row: number; message: string };
export type CaseFile = { cases: FileCase[]; fields: GradeField[]; problems: FileProblem[]; format: "csv" | "json" };

const SIDES = { team: ["team_"], ai: ["ai_"], outcome: ["outcome_", "final_"] } as const;
const ID_COLUMNS = ["id", "case_id", "case", "ref", "reference"];
/** Names that hold money. Their values may carry a currency sign or thousands separators, which are dropped. */
const MONEY = /(amount|total|price|cost|reserve|refund|payout|paid|fee|value)/i;

const fieldName = (s: string) => s.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");

/** A cell as a value: blank is absent, true and false are booleans, numbers are numbers, the rest is text. */
export function cellValue(raw: string, name: string): Value | undefined {
  const t = raw.trim();
  if (!t) return undefined;
  if (/^(true|yes)$/i.test(t)) return true;
  if (/^(false|no)$/i.test(t)) return false;
  const money = MONEY.test(name) ? t.replace(/^[^\d-]+/, "").replace(/,/g, "") : t;
  if (/^-?\d+(\.\d+)?$/.test(money)) return Number(money);
  return t;
}

/** Fields graded: those with an outcome. Money-like numbers match within no tolerance, everything else exactly. */
export function inferFields(cases: Case[]): GradeField[] {
  const seen = new Map<string, Value[]>();
  for (const c of cases) for (const [k, v] of Object.entries(c.outcome?.fields ?? {})) seen.set(k, [...(seen.get(k) ?? []), v]);
  return [...seen].map(([name, vs]) => (MONEY.test(name) && vs.every((v) => typeof v === "number") ? { name, kind: "amount" as const, tolerance: 0 } : { name, kind: "exact" as const }));
}

const iso = (raw: string | undefined) => {
  if (!raw?.trim()) return undefined;
  const t = Date.parse(raw.trim());
  return Number.isNaN(t) ? null : new Date(t).toISOString();
};

function readCsv(text: string): CaseFile {
  const rows = parseCsv(text);
  const problems: FileProblem[] = [];
  if (rows.length < 2) return { cases: [], fields: [], problems: [{ row: 1, message: "The file has no cases under its header row." }], format: "csv" };
  const header = rows[0]!.map(fieldName);
  const idCol = header.findIndex((h) => ID_COLUMNS.includes(h));
  const col = (side: keyof typeof SIDES) =>
    header.flatMap((h, i) => {
      const p = SIDES[side].find((x) => h.startsWith(x));
      const name = p ? h.slice(p.length) : "";
      return p && name && name !== "step" ? [{ i, name }] : [];
    });
  const team = col("team");
  const ai = col("ai");
  const outcome = col("outcome");
  if (!outcome.length) problems.push({ row: 1, message: "No outcome_ columns, so nothing can be graded. Add what really happened, such as outcome_decision." });
  if (!ai.length) problems.push({ row: 1, message: "No ai_ columns. Add the AI's answer for each case, such as ai_decision." });
  const at = (name: string) => header.indexOf(name);
  const cases: FileCase[] = [];
  const refs = new Set<string>();
  rows.slice(1).forEach((r, n) => {
    const row = n + 2;
    const ref = (idCol >= 0 ? r[idCol] : "")?.trim() || `row_${row}`;
    if (refs.has(ref)) {
      problems.push({ row, message: `Case ${ref} appears twice. The second is left out.` });
      return;
    }
    refs.add(ref);
    const read = (cols: { i: number; name: string }[]) => {
      const f: Record<string, Value> = {};
      for (const c of cols) {
        const v = cellValue(r[c.i] ?? "", c.name);
        if (v !== undefined) f[c.name] = v;
      }
      return f;
    };
    const step = (side: "team" | "ai", fields: Record<string, Value>): Step[] => (Object.keys(fields).length ? [{ action: (r[at(`${side}_step`)] ?? "").trim() || "decide", fields }] : []);
    const o = read(outcome);
    const opened = iso(r[at("opened_at")]);
    const closed = iso(r[at("closed_at")]);
    if (opened === null || closed === null) problems.push({ row, message: "A date could not be read, so it was left out. Use a form such as 2026-09-14T15:30:00Z." });
    const changed = (r[at("changed")] ?? "").trim();
    cases.push({
      id: ref,
      ref,
      openedAt: opened ?? undefined,
      closedAt: closed ?? undefined,
      team: step("team", read(team)),
      ai: step("ai", read(ai)),
      outcome: Object.keys(o).length ? { fields: o, ...(changed ? { changed } : {}) } : undefined,
    });
  });
  return { cases, fields: inferFields(cases), problems, format: "csv" };
}

function readJson(text: string): CaseFile {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { cases: [], fields: [], problems: [{ row: 1, message: "This is not valid JSON." }], format: "json" };
  }
  const list = Array.isArray(raw) ? raw : (raw as { cases?: unknown })?.cases;
  if (!Array.isArray(list)) return { cases: [], fields: [], problems: [{ row: 1, message: "Expected { \"cases\": [...] }." }], format: "json" };
  const problems: FileProblem[] = [];
  const cases: FileCase[] = [];
  const steps = (x: unknown): Step[] => (Array.isArray(x) ? x.filter((s) => s && typeof s.action === "string").map((s) => ({ action: s.action, fields: typeof s.fields === "object" && s.fields ? s.fields : {} })) : []);
  list.forEach((c, n) => {
    if (!c || typeof c !== "object" || typeof (c as { id?: unknown }).id !== "string") {
      problems.push({ row: n + 1, message: "A case needs an id." });
      return;
    }
    const x = c as { id: string; opened_at?: string; closed_at?: string; team?: unknown; ai?: unknown; outcome?: { fields?: Record<string, Value>; changed?: string } };
    cases.push({ id: x.id, ref: x.id, openedAt: x.opened_at, closedAt: x.closed_at, team: steps(x.team), ai: steps(x.ai), outcome: x.outcome?.fields ? { fields: x.outcome.fields, ...(x.outcome.changed ? { changed: x.outcome.changed } : {}) } : undefined });
  });
  return { cases, fields: inferFields(cases), problems, format: "json" };
}

/** Reads either format, by its name or, failing that, its first character. */
export function readCaseFile(text: string, filename = ""): CaseFile {
  const json = /\.json$/i.test(filename) || (!/\.csv$/i.test(filename) && /^\s*[[{]/.test(text));
  return json ? readJson(text) : readCsv(text);
}

/** The cases as the API takes them. */
export const toApiCases = (cases: FileCase[]) =>
  cases.map((c) => ({ id: c.ref, ...(c.openedAt ? { opened_at: c.openedAt } : {}), ...(c.closedAt ? { closed_at: c.closedAt } : {}), team: c.team, ai: c.ai, ...(c.outcome ? { outcome: c.outcome } : {}) }));

/** A file to start from: the shape, with three cases. */
export const SAMPLE_CSV = `id,opened_at,team_decision,team_amount,ai_step,ai_decision,ai_amount,outcome_decision,outcome_amount,changed
ord_48213,2026-09-02T14:10:00Z,refund,42.00,issue_refund,refund,42.00,refund,42.00,
ord_48214,2026-09-02T15:32:00Z,refund,118.50,issue_refund,refund,128.50,refund,118.50,
ord_48215,2026-09-03T09:05:00Z,refund,64.00,deny_refund,deny,,deny,,Refund reversed: the order was never returned
`;
