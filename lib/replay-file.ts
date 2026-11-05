/**
 * Reads a history file for a replay, in the browser, before anything is sent. It says exactly which lines it could not
 * read, by the line number a person sees in their spreadsheet, and sends only what it could.
 */
export type PastAction = { occurred_at: string; agent: string; action: string; amount?: number; customer?: string; facts?: Record<string, string | number> };
export type FileProblem = { line: number; message: string };
export type ReadFile = { actions: PastAction[]; problems: FileProblem[]; total: number };

export const REPLAY_COLUMNS = ["occurred_at", "agent", "action", "amount", "customer"];
const MONEY = new Set(["refund", "store_credit", "goodwill_payment", "discount", "purchase_order"]);
const FACT_KEY = /^[a-z][a-z0-9_]{0,39}$/;

/** A spreadsheet's CSV: quoted cells, doubled quotes, line breaks inside quotes, and any line ending. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const body = text.replace(/^﻿/, "");
  for (let i = 0; i < body.length; i++) {
    const c = body[i]!;
    if (quoted) {
      if (c === '"' && body[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(cell);
      cell = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && body[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += c;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((x) => x.trim()));
}

const dollarsToCents = (s: string) => {
  const n = Number(s.replace(/[$,\s]/g, ""));
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : undefined;
};
const normal = (s: string) => s.trim().toLowerCase().replace(/[\s-]+/g, "_");

/** Turns a file's rows into actions. An agent may be named by its id or its name, and an action by its id or label. */
export function readReplayFile(text: string, agents: { id: string; name: string }[], actionTypes: { id: string; label: string }[]): ReadFile {
  const rows = parseCsv(text);
  if (!rows.length) return { actions: [], problems: [{ line: 1, message: "The file is empty." }], total: 0 };
  const head = rows[0]!.map(normal);
  const missing = ["occurred_at", "agent", "action"].filter((c) => !head.includes(c));
  if (missing.length) return { actions: [], problems: [{ line: 1, message: `The first line needs these columns: ${missing.join(", ")}.` }], total: rows.length - 1 };
  const agentBy = new Map(agents.flatMap((a) => [[a.id.toLowerCase(), a.id], [a.name.toLowerCase(), a.id]] as const));
  const typeBy = new Map(actionTypes.flatMap((t) => [[t.id, t.id], [normal(t.label), t.id]] as const));
  const at = (name: string) => head.indexOf(name);
  const actions: PastAction[] = [];
  const problems: FileProblem[] = [];
  for (const [i, r] of rows.slice(1).entries()) {
    const line = i + 2;
    const get = (name: string) => (at(name) === -1 ? "" : (r[at(name)] ?? "").trim());
    const when = new Date(get("occurred_at"));
    const agent = agentBy.get(get("agent").toLowerCase());
    const action = typeBy.get(normal(get("action")));
    const rawAmount = get("amount");
    const amount = rawAmount ? dollarsToCents(rawAmount) : undefined;
    const problem = Number.isNaN(when.getTime()) ? `"${get("occurred_at")}" is not a date.` : !agent ? `No agent called "${get("agent")}".` : !action ? `"${get("action")}" is not a kind of action Warg knows.` : rawAmount && amount === undefined ? `"${rawAmount}" is not an amount.` : MONEY.has(action) && amount === undefined ? `A ${action.replace(/_/g, " ")} needs an amount.` : undefined;
    if (problem || !agent || !action) {
      problems.push({ line, message: problem! });
      continue;
    }
    const facts: Record<string, string | number> = {};
    head.forEach((h, c) => {
      const v = (r[c] ?? "").trim();
      if (!REPLAY_COLUMNS.includes(h) && v && FACT_KEY.test(h)) facts[h] = v !== "" && Number.isFinite(Number(v)) ? Number(v) : v.slice(0, 500);
    });
    actions.push({ occurred_at: when.toISOString(), agent, action, ...(amount !== undefined ? { amount } : {}), ...(get("customer") ? { customer: get("customer").slice(0, 128) } : {}), ...(Object.keys(facts).length ? { facts } : {}) });
  }
  return { actions, problems, total: rows.length - 1 };
}
