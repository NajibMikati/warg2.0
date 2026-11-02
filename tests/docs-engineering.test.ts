import { readdirSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { appendOnlyTables, decisionCases, eventTypes, rlsTable, unreachableTables, VERIFY_SNIPPET, workedEvent, type DecisionCase } from "@/content/docs-engineering";
import { allDocs } from "@/content/docs-nav";
import { canonical } from "@/server/core/canonical";
import { decide, type DecidePolicy } from "@/server/core/decide";
import { GENESIS, hashEvent } from "@/server/core/record";
import type { PolicyNode } from "@/lib/types";
import { check, setup, type Setup } from "./helpers";

/** The Architecture pages state how the system behaves. These tests make that statement true, or fail. */

const step = (field: string, operator: "gt" | "gte", value: string, outcome: "route" | "block" | "safer", target?: string): PolicyNode[] => [
  { id: "c", kind: "condition", field, operator, value },
  { id: "o", kind: "outcome", outcome, target },
];
const samples: Record<NonNullable<DecisionCase["policies"]>[number], DecidePolicy> = {
  over500Person: { id: "pol_a", name: "Over $500", version: 1, nodes: step("amount", "gt", "500", "route") },
  over5000Block: { id: "pol_b", name: "Over $5,000", version: 1, nodes: step("amount", "gt", "5000", "block") },
  needsRate: { id: "pol_c", name: "Big discounts", version: 1, nodes: step("rate", "gte", "20", "block") },
  saferCredit: { id: "pol_d", name: "Credit instead", version: 1, nodes: step("amount", "gt", "500", "safer", "Store credit") },
};

describe("the decision table", () => {
  for (const c of decisionCases) {
    it(c.name, () => {
      const max = c.authority === undefined ? null : c.authority;
      const authority = Object.fromEntries(["refund", "discount", "email_send", "access_grant"].map((a) => [a, max]));
      const d = decide({
        action: c.action,
        amount: c.amount,
        metadata: c.metadata,
        agent: { status: c.agent?.status ?? "active", watch_only: c.agent?.watch_only ?? false, limits: c.agent?.limits ?? {} },
        policies: (c.policies ?? []).map((p) => samples[p]),
        chain: c.noOne ? [] : [{ id: "usr_1", name: "One Person", groups: [], authority }],
      });
      expect(d.outcome).toBe(c.outcome);
    });
  }
  it("watch only keeps the real answer", () => {
    const c = decisionCases.find((x) => x.agent?.watch_only)!;
    const d = decide({ action: c.action, amount: c.amount, agent: { status: "active", watch_only: true, limits: c.agent!.limits! }, policies: [samples.over5000Block], chain: [] });
    expect(d.would_have?.outcome).toBe("block");
  });
});

describe("the worked hash", () => {
  it("canonical form is what the page prints", () => expect(canonical(workedEvent.content)).toBe(workedEvent.canonical));
  it("the hash is what the page prints", () => {
    expect(workedEvent.prev_hash).toBe(GENESIS);
    expect(hashEvent(GENESIS, workedEvent.content as Parameters<typeof hashEvent>[1])).toBe(workedEvent.hash);
    expect(createHash("sha256").update(`${GENESIS}\n${workedEvent.canonical}`).digest("hex")).toBe(workedEvent.hash);
  });
});

describe("against real Postgres", () => {
  let s: Setup;
  beforeAll(async () => {
    s = await setup();
  });

  /** The page's own text, run as written. */
  const verifyChain = new Function("createHash", `${VERIFY_SNIPPET.replace(/^import .*$/m, "")}\nreturn verifyChain;`)(createHash) as (e: unknown[]) => { valid: boolean; seq?: number; head_hash?: string; events?: number };

  const events = async () => {
    for (let i = 0; i < 3; i++) await check(s.testKey, { agent: "agt_support", action: "refund", amount: 1000 + i, metadata: { note: "é, and a \"quote\"", nested: { b: 1, a: [1, null] } } });
    const { rows } = await s.db.query<Record<string, unknown>>("SELECT workspace_id, mode, seq, id, type, subject, occurred_at, payload, prev_hash, hash FROM record_events WHERE mode = 'test' ORDER BY seq");
    return rows.map((r) => ({ ...r, seq: Number(r.seq) })) as ({ seq: number; hash: string; payload: Record<string, unknown> } & Record<string, unknown>)[];
  };

  it("the printed verifier accepts a real chain and returns its head", async () => {
    const e = await events();
    const v = verifyChain(e);
    expect(v.valid).toBe(true);
    expect(v.events).toBe(e.length);
    expect(v.head_hash).toBe(e[e.length - 1]!.hash);
  });
  it("the printed verifier ignores the API's `object` field", async () => {
    const e = await events();
    expect(verifyChain(e.map((x) => ({ object: "record_event", ...x }))).valid).toBe(true);
  });
  it("the printed verifier catches what the page says it catches", async () => {
    const e = await events();
    const changed = structuredClone(e);
    changed[1]!.payload.amount = 1;
    expect(verifyChain(changed)).toMatchObject({ valid: false, seq: 2 });
    expect(verifyChain([e[0], ...e.slice(2)])).toMatchObject({ valid: false, seq: 2 });
    expect(verifyChain([e[1], e[0], ...e.slice(2)]).valid).toBe(false);
  });
  it("each table has the row level security the page states", async () => {
    const { rows } = await s.db.query<{ tablename: string; qual: string; roles: string[] | string }>("SELECT tablename, qual, roles FROM pg_policies WHERE schemaname = 'public'");
    for (const t of rlsTable) {
      const p = rows.find((r) => r.tablename === t.table);
      expect(p, t.table).toBeDefined();
      expect(p!.qual).toContain("warg_workspace()");
      expect(p!.qual.includes("warg_mode()"), t.table).toBe(t.sees === "workspace and mode");
    }
    expect(rows.map((r) => r.tablename).sort()).toEqual(rlsTable.map((t) => t.table).sort());
  });
  it("the request role cannot touch the tables the page says it cannot", async () => {
    for (const t of unreachableTables) {
      for (const priv of ["SELECT", "INSERT", "UPDATE", "DELETE"]) {
        const { rows } = await s.db.query<{ ok: boolean }>("SELECT has_table_privilege('warg_app', $1, $2) AS ok", [t, priv]);
        expect(rows[0]!.ok, `${priv} on ${t}`).toBe(false);
      }
    }
  });
  it("the request role cannot change an agent's owner, only what the page lists", async () => {
    const col = async (c: string) => (await s.db.query<{ ok: boolean }>("SELECT has_column_privilege('warg_app', 'agents', $1, 'UPDATE') AS ok", [c])).rows[0]!.ok;
    for (const c of ["status", "watch_only", "limits", "model"]) expect(await col(c), c).toBe(true);
    for (const c of ["owner_id", "workspace_id", "name"]) expect(await col(c), c).toBe(false);
  });
  it("append-only tables refuse changes, even from their owner", async () => {
    await events();
    for (const t of appendOnlyTables) {
      const { rows } = await s.db.query<{ n: number }>(`SELECT count(*)::int AS n FROM pg_trigger WHERE tgrelid = '${t}'::regclass AND tgname LIKE '%append_only'`);
      expect(rows[0]!.n, t).toBe(1);
    }
    await expect(s.db.query("UPDATE record_events SET type = 'x'")).rejects.toThrow(/append only/);
    await expect(s.db.query("DELETE FROM record_events")).rejects.toThrow(/append only/);
    await expect(s.db.query("TRUNCATE record_events")).rejects.toThrow(/append only/);
  });
});

describe("the pages", () => {
  const source = (dir: string): string => readdirSync(dir, { withFileTypes: true }).map((e) => (e.isDirectory() ? source(`${dir}/${e.name}`) : e.name.endsWith(".ts") ? readFileSync(`${dir}/${e.name}`, "utf8") : "")).join("\n");
  const server = `${source("server/api")}\n${readFileSync("server/admin.ts", "utf8")}`;

  it("the event catalogue is every event the server writes", () => {
    const written = [...new Set([...server.matchAll(/type: "([a-z_]+\.[a-z_]+)"/g)].map((m) => m[1]!))].sort();
    expect(eventTypes.map((e) => e[0]).sort()).toEqual(written);
  });
  it("every internal link points at a page that exists", () => {
    const slugs = new Set(allDocs.map((d) => `/docs${d.slug ? `/${d.slug}` : ""}`));
    for (const d of allDocs.filter((x) => x.slug.startsWith("architecture"))) {
      for (const m of JSON.stringify(d.blocks).matchAll(/\]\((\/docs[^)#]*)/g)) expect(slugs.has(m[1]!), `${d.slug} links to ${m[1]}`).toBe(true);
    }
  });
  it("the pages use no long dashes", () => {
    for (const d of allDocs.filter((x) => x.slug.startsWith("architecture"))) expect(JSON.stringify(d.blocks), d.slug).not.toMatch(/—/);
  });
});
