import { createHash } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { addAgent, createApiKey, createWorkspace, revokeApiKey } from "@/server/admin";
import { asCaller, mintKey } from "@/server/api/auth";
import { verifyRecord } from "@/server/api/ledger";
import { call, check, setup, type Setup } from "./helpers";

let s: Setup;
beforeAll(async () => {
  s = await setup();
});
afterAll(() => s.db.close());

const refund = (amount: number) => ({ agent: "agt_support", action: "refund", amount, customer: "cus_omar" });
const error = async (res: Response) => ((await res.json()) as { error: { code: string; message: string; param?: string } }).error;

describe("authentication", () => {
  it.each([
    ["no key", null],
    ["a malformed key", "nope"],
    ["a well-formed key that does not exist", mintKey("live").key],
  ])("refuses %s", async (_name, key) => {
    const res = await call(key, "POST", "/v1/checks", refund(100));
    expect(res.status).toBe(401);
    expect((await error(res)).code).toBe("unauthorized");
  });
  it("refuses a revoked key at once", async () => {
    const k = await createApiKey(s.db, s.workspace, "test", "Soon gone");
    expect((await check(k.key, refund(100))).status).toBe(200);
    await revokeApiKey(s.db, k.id);
    expect((await check(k.key, refund(100))).status).toBe(401);
  });
  it("enforces scopes", async () => {
    const agentOnly = await createApiKey(s.db, s.workspace, "test", "Agent", ["checks:write"]);
    expect((await check(agentOnly.key, refund(100))).status).toBe(200);
    const read = await call(agentOnly.key, "GET", "/v1/actions");
    expect(read.status).toBe(403);
    expect((await error(read)).code).toBe("forbidden");
    expect((await call(agentOnly.key, "PATCH", "/v1/agents/agt_support", { status: "paused" })).status).toBe(403);
  });
  it("never stores the key itself", async () => {
    const k = await createApiKey(s.db, s.workspace, "test", "Secret");
    const { rows } = await s.db.query("SELECT * FROM api_keys WHERE id = $1", [k.id]);
    expect(JSON.stringify(rows)).not.toContain(k.key);
  });
});

describe("validation", () => {
  it.each([
    ["a missing agent", { action: "refund", amount: 1 }, "agent"],
    ["an unknown action", { agent: "agt_support", action: "wire_transfer", amount: 1 }, "action"],
    ["a money action with no amount", { agent: "agt_support", action: "refund" }, "amount"],
    ["a negative amount", refund(-5), "amount"],
    ["dollars with cents", refund(10.5), "amount"],
    ["a misspelled field", { agent: "agt_support", action: "refund", ammount: 100 }, "ammount"],
    ["another currency", { ...refund(100), currency: "eur" }, "currency"],
    ["too many metadata keys", { ...refund(100), metadata: Object.fromEntries(Array.from({ length: 21 }, (_, i) => [`k${i}`, i])) }, "metadata"],
  ])("refuses %s and names the field", async (_name, body, param) => {
    const res = await check(s.testKey, body);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("invalid_request");
    expect(res.body.error.param).toBe(param);
  });
  it.each([
    ["broken JSON", "{not json"],
    ["a NUL character", JSON.stringify({ ...refund(100), customer: "a\u0000b" })],
    ["a broken surrogate pair", JSON.stringify({ ...refund(100), metadata: { note: "\ud83d" } })],
    ["a body over 64 KB", JSON.stringify({ ...refund(100), metadata: { note: "x".repeat(70000) } })],
  ])("refuses %s with a 400, not a crash", async (_name, raw) => {
    expect((await call(s.testKey, "POST", "/v1/checks", raw)).status).toBe(400);
  });
  it("says 404 for an agent that is not here", async () => {
    const res = await check(s.testKey, { ...refund(100), agent: "agt_nobody" });
    expect(res.status).toBe(404);
    expect(res.body.error.param).toBe("agent");
  });
});

describe("a check", () => {
  it("approves under the limit, with a decision on the record", async () => {
    const res = await check(s.testKey, refund(30000));
    expect(res.body).toMatchObject({ outcome: "approve", livemode: false });
    expect(res.body.hash).toMatch(/^[0-9a-f]{64}$/);
    const d = await (await call(s.testKey, "GET", `/v1/decisions/${res.body.decision}`)).json();
    expect(d).toMatchObject({ outcome: "approve", action: res.body.id, decided_by: { kind: "policy" }, policy: "pol_refunds", hash: res.body.hash });
    const a = await (await call(s.testKey, "GET", `/v1/actions/${res.body.id}`)).json();
    expect(a).toMatchObject({ status: "approved", amount: 30000, type: "refund", customer: "cus_omar" });
  });
  it("sends a refund over the policy's line to the support lead, with no decision yet", async () => {
    const res = await check(s.testKey, refund(86000));
    expect(res.body).toMatchObject({ outcome: "send_to_person", to: "Maya Chen", to_id: "usr_maya", decision: null });
    const a = await (await call(s.testKey, "GET", `/v1/actions/${res.body.id}`)).json();
    expect(a).toMatchObject({ status: "waiting", assigned_to: "usr_maya" });
  });
  it("blocks what policy blocks", async () => {
    const res = await check(s.testKey, refund(600000));
    expect(res.body.outcome).toBe("block");
    expect((await (await call(s.testKey, "GET", `/v1/actions/${res.body.id}`)).json()).status).toBe("blocked");
  });
});

describe("safe retries", () => {
  it("returns the first answer and creates one action", async () => {
    const key = "retry-1";
    const a = await check(s.testKey, refund(12300), { "Idempotency-Key": key });
    const b = await check(s.testKey, refund(12300), { "Idempotency-Key": key });
    expect(b.body).toEqual(a.body);
    expect(b.headers.get("idempotent-replayed")).toBe("true");
    const { rows } = await s.db.query("SELECT count(*)::int AS n FROM actions WHERE id = $1", [a.body.id]);
    expect(rows[0]!.n).toBe(1);
  });
  it("treats the same body with its keys reordered as the same request", async () => {
    const key = "retry-2";
    const a = await check(s.testKey, { agent: "agt_support", action: "refund", amount: 100 }, { "Idempotency-Key": key });
    const b = await check(s.testKey, { amount: 100, action: "refund", agent: "agt_support" }, { "Idempotency-Key": key });
    expect(b.body.id).toBe(a.body.id);
  });
  it("refuses the same key with a different body", async () => {
    const key = "retry-3";
    await check(s.testKey, refund(100), { "Idempotency-Key": key });
    const b = await check(s.testKey, refund(200), { "Idempotency-Key": key });
    expect(b.status).toBe(409);
    expect(b.body.error.code).toBe("idempotency_conflict");
  });
  it("gives one action when the same key races itself", async () => {
    const key = "retry-race";
    const all = await Promise.all(Array.from({ length: 8 }, () => check(s.testKey, refund(777), { "Idempotency-Key": key })));
    expect(new Set(all.map((r) => r.body.id)).size).toBe(1);
    const { rows } = await s.db.query("SELECT count(*)::int AS n FROM actions WHERE amount = 777");
    expect(rows[0]!.n).toBe(1);
  });
  it("does not save a failed request, so it can be retried", async () => {
    const key = "retry-4";
    expect((await check(s.testKey, { ...refund(100), agent: "agt_nobody" }, { "Idempotency-Key": key })).status).toBe(404);
    expect((await check(s.testKey, refund(100), { "Idempotency-Key": key })).status).toBe(200);
  });
  it("frees a key after 24 hours", async () => {
    const key = "retry-5";
    const a = await check(s.testKey, refund(100), { "Idempotency-Key": key });
    await s.db.query("UPDATE idempotency_keys SET created_at = now() - interval '25 hours' WHERE key = $1", [key]);
    const b = await check(s.testKey, refund(100), { "Idempotency-Key": key });
    expect(b.body.id).not.toBe(a.body.id);
  });
  it("keeps keys apart between test and live", async () => {
    const key = "retry-modes";
    const a = await check(s.testKey, refund(100), { "Idempotency-Key": key });
    const b = await check(s.liveKey, refund(100), { "Idempotency-Key": key });
    expect(b.body.id).not.toBe(a.body.id);
  });
});

describe("isolation", () => {
  let other: { id: string; key: string };
  beforeAll(async () => {
    const id = await createWorkspace(s.db, "Other Co");
    await addAgent(s.db, id, { id: "agt_support", name: "Their agent", vendor: "in_house", limits: { refund: 100 } });
    other = { id, key: (await createApiKey(s.db, id, "test", "Other")).key };
  });

  it("cannot reach another workspace's action or decision by id", async () => {
    const mine = await check(s.testKey, refund(100));
    for (const path of [`/v1/actions/${mine.body.id}`, `/v1/decisions/${mine.body.decision}`]) {
      expect((await call(s.testKey, "GET", path)).status).toBe(200);
      expect((await call(other.key, "GET", path)).status).toBe(404);
    }
  });
  it("uses its own agent when ids match across workspaces", async () => {
    const theirs = await check(other.key, refund(5000));
    expect(theirs.body.outcome).toBe("block"); // Over their $1.00 limit, with no one to send it to.
  });
  it("lists only its own", async () => {
    const list = (await (await call(other.key, "GET", "/v1/actions?limit=100")).json()) as { data: { agent: string; customer: string }[] };
    const { rows } = await s.db.query<{ n: number }>("SELECT count(*)::int AS n FROM actions WHERE workspace_id = $1 AND mode = 'test'", [other.id]);
    expect(list.data.length).toBe(rows[0]!.n);
  });
  it("is enforced by the database, even with no filter in the query", async () => {
    await check(s.testKey, refund(100));
    await asCaller(s.db, { workspaceId: other.id, mode: "test" }, async (tx) => {
      for (const table of ["actions", "decisions", "record_events", "agents", "policies", "people"]) {
        const { rows } = await tx.query<{ workspace_id: string }>(`SELECT workspace_id FROM ${table}`);
        expect(rows.every((r) => r.workspace_id === other.id), table).toBe(true);
      }
    });
  });
  it("cannot write into another workspace, even by naming it", async () => {
    await expect(
      asCaller(s.db, { workspaceId: other.id, mode: "test" }, (tx) => tx.query("INSERT INTO actions (workspace_id, mode, id, agent_id, type, summary, status, reason, created_at) VALUES ($1, 'test', 'act_x', 'agt_support', 'refund', 'x', 'approved', 'x', now())", [s.workspace])),
    ).rejects.toThrow(/row-level security/);
  });
  it("cannot read keys or workspaces at all", async () => {
    await asCaller(s.db, { workspaceId: s.workspace, mode: "test" }, async (tx) => {
      await expect(tx.query("SELECT * FROM api_keys")).rejects.toThrow(/permission denied/);
    });
    await asCaller(s.db, { workspaceId: s.workspace, mode: "test" }, async (tx) => {
      await expect(tx.query("SELECT * FROM workspaces")).rejects.toThrow(/permission denied/);
    });
  });
  it("cannot change a person's authority or a policy, which only the owner can do", async () => {
    await asCaller(s.db, { workspaceId: s.workspace, mode: "test" }, async (tx) => {
      await expect(tx.query("UPDATE authority SET max_amount = NULL")).rejects.toThrow(/permission denied/);
    });
    await asCaller(s.db, { workspaceId: s.workspace, mode: "test" }, async (tx) => {
      await expect(tx.query("INSERT INTO policy_versions (workspace_id, policy_id, version, nodes, sentence, published_by) VALUES ($1, 'pol_refunds', 99, '[]', 'x', 'x')", [s.workspace])).rejects.toThrow(/permission denied/);
    });
  });
  it("sees test and live as separate worlds", async () => {
    const t = await check(s.testKey, refund(100));
    const l = await check(s.liveKey, refund(100));
    expect(l.body.livemode).toBe(true);
    expect((await call(s.liveKey, "GET", `/v1/actions/${t.body.id}`)).status).toBe(404);
    expect((await call(s.testKey, "GET", `/v1/actions/${l.body.id}`)).status).toBe(404);
  });
});

describe("the record", () => {
  it("verifies, with one chain per mode, after many writes at once", async () => {
    await Promise.all(Array.from({ length: 20 }, (_, i) => check(s.liveKey, refund(1000 + i))));
    const body = (await (await call(s.liveKey, "GET", "/v1/record/verify")).json()) as { valid: boolean; events: number };
    expect(body.valid).toBe(true);
    expect(body.events).toBeGreaterThan(40);
  });
  it("cannot be changed or removed, even by the database's owner", async () => {
    await expect(s.db.query("UPDATE record_events SET payload = '{}'::jsonb")).rejects.toThrow(/append only/);
    await expect(s.db.query("DELETE FROM record_events")).rejects.toThrow(/append only/);
    await expect(s.db.query("TRUNCATE record_events")).rejects.toThrow(/append only/);
    await expect(s.db.query("UPDATE decisions SET outcome = 'approve'")).rejects.toThrow(/append only/);
    await expect(s.db.query("DELETE FROM policy_versions")).rejects.toThrow(/append only/);
  });
  it("is refused to the app role too", async () => {
    await asCaller(s.db, { workspaceId: s.workspace, mode: "test" }, async (tx) => {
      await expect(tx.query("UPDATE record_events SET type = 'x'")).rejects.toThrow(/permission denied/);
    });
  });
  it("shows it when someone with full access turns the protection off and edits it", async () => {
    const a = await check(s.testKey, refund(4242));
    const before = (await (await call(s.testKey, "GET", "/v1/record/verify")).json()) as { valid: boolean };
    expect(before.valid).toBe(true);
    await s.db.query("ALTER TABLE record_events DISABLE TRIGGER record_events_append_only");
    await s.db.query("UPDATE record_events SET payload = jsonb_set(payload, '{amount}', '1') WHERE subject = $1 AND type = 'action.proposed'", [a.body.id]);
    await s.db.query("ALTER TABLE record_events ENABLE TRIGGER record_events_append_only");
    const after = await asCaller(s.db, { workspaceId: s.workspace, mode: "test" }, (tx) => verifyRecord(tx, { workspaceId: s.workspace, mode: "test" }));
    expect(after).toMatchObject({ valid: false, problem: "Its content does not match its hash." });
    // The live chain is untouched.
    expect((await (await call(s.liveKey, "GET", "/v1/record/verify")).json() as { valid: boolean }).valid).toBe(true);
  });
});

describe("the record, read from outside", () => {
  // Written from the docs (docs/api/record), importing nothing from Warg, as a customer would write it.
  const canon = (v: unknown): string => {
    if (Array.isArray(v)) return `[${v.map(canon).join(",")}]`;
    if (v && typeof v === "object") {
      const o = v as Record<string, unknown>;
      return `{${Object.keys(o).sort().map((k) => `${JSON.stringify(k)}:${canon(o[k])}`).join(",")}}`;
    }
    return JSON.stringify(v);
  };
  async function verifyFromOutside(key: string) {
    let prev = "0".repeat(64);
    let expected = 1;
    let cursor: string | null = null;
    do {
      const res: Response = await call(key, "GET", `/v1/record/events?limit=50${cursor ? `&cursor=${cursor}` : ""}`);
      const page = (await res.json()) as { data: Record<string, unknown>[]; next_cursor: string | null };
      for (const e of page.data) {
        const { hash, prev_hash, object: _object, ...content } = e;
        if (e.seq !== expected++ || prev_hash !== prev) return { ok: false, prev };
        if (createHash("sha256").update(`${prev}\n${canon(content)}`).digest("hex") !== hash) return { ok: false, prev };
        prev = hash as string;
      }
      cursor = page.next_cursor;
    } while (cursor);
    return { ok: true, prev };
  }
  it("gives the same answer as Warg, with no help from Warg's code", async () => {
    await check(s.liveKey, refund(5000));
    const outside = await verifyFromOutside(s.liveKey);
    const inside = (await (await call(s.liveKey, "GET", "/v1/record/verify")).json()) as { valid: boolean; head_hash: string };
    expect(outside.ok).toBe(true);
    expect(inside.valid).toBe(true);
    expect(outside.prev).toBe(inside.head_hash);
  });
  it("needs the right scope", async () => {
    const agentOnly = await createApiKey(s.db, s.workspace, "live", "Agent", ["checks:write"]);
    expect((await call(agentOnly.key, "GET", "/v1/record/events")).status).toBe(403);
  });
  it("keeps test and live chains apart", async () => {
    const res = await call(s.liveKey, "GET", "/v1/record/events?limit=100");
    const page = (await res.json()) as { data: { mode: string }[] };
    expect(page.data.every((e) => e.mode === "live")).toBe(true);
  });
});

describe("agents", () => {
  it("merges limits, and takes effect on the next check", async () => {
    const res = await call(s.liveKey, "PATCH", "/v1/agents/agt_phone", { limits: { refund: 1 } });
    expect(res.status).toBe(200);
    const updated = (await res.json()) as { limits: Record<string, number> };
    expect(updated.limits.refund).toBe(1);
    expect(Object.keys(updated.limits).length).toBeGreaterThan(1);
    expect((await check(s.liveKey, { agent: "agt_phone", action: "refund", amount: 5000 })).body.outcome).toBe("send_to_person");
  });
  it("puts the change on the record, before and after", async () => {
    await call(s.liveKey, "PATCH", "/v1/agents/agt_it", { status: "paused" });
    const { rows } = await s.db.query<{ payload: { before: { status: string }; after: { status: string } } }>("SELECT payload FROM record_events WHERE type = 'agent.updated' AND subject = 'agt_it' AND mode = 'live'");
    expect(rows[0]!.payload).toMatchObject({ before: { status: "active" }, after: { status: "paused" } });
    expect((await check(s.liveKey, { agent: "agt_it", action: "access_grant", metadata: { system: "payroll" } })).body.outcome).toBe("block");
  });
  it("records Watch only without holding, and never gives a person work", async () => {
    await call(s.liveKey, "PATCH", "/v1/agents/agt_support", { watch_only: true });
    const res = await check(s.liveKey, refund(600000));
    expect(res.body).toMatchObject({ outcome: "approve", watch_only: true, would_have: { outcome: "block" } });
    expect((await (await call(s.liveKey, "GET", `/v1/decisions/${res.body.decision}`)).json() as { would_have: { outcome: string } }).would_have.outcome).toBe("block");
    await call(s.liveKey, "PATCH", "/v1/agents/agt_support", { watch_only: false });
  });
  it("refuses a negative limit", async () => {
    expect((await call(s.liveKey, "PATCH", "/v1/agents/agt_support", { limits: { refund: -1 } })).status).toBe(400);
  });
  it("says 404 for someone else's agent", async () => {
    expect((await call(s.liveKey, "PATCH", "/v1/agents/agt_nobody", { status: "paused" })).status).toBe(404);
  });
});

describe("pagination", () => {
  it("walks every page once, newest first", async () => {
    const k = await createApiKey(s.db, s.workspace, "test", "Pages");
    const seen: string[] = [];
    let cursor: string | null = null;
    do {
      const res: Response = await call(k.key, "GET", `/v1/actions?limit=7${cursor ? `&cursor=${cursor}` : ""}`);
      const page = (await res.json()) as { data: { id: string }[]; has_more: boolean; next_cursor: string | null };
      expect(page.data.length).toBeLessThanOrEqual(7);
      seen.push(...page.data.map((a) => a.id));
      cursor = page.next_cursor;
    } while (cursor);
    expect(new Set(seen).size).toBe(seen.length);
    expect(seen).toEqual([...seen].sort().reverse());
    const { rows } = await s.db.query<{ n: number }>("SELECT count(*)::int AS n FROM actions WHERE workspace_id = $1 AND mode = 'test'", [s.workspace]);
    expect(seen.length).toBe(rows[0]!.n);
  });
  it.each(["limit=0", "limit=101", "limit=abc", "cursor=garbage", "status=nonsense"])("refuses %s", async (q) => {
    expect((await call(s.testKey, "GET", `/v1/actions?${q}`)).status).toBe(400);
  });
});

describe("rate limits", () => {
  it("answers 429 with Retry-After above the limit, per key", async () => {
    const k = await createApiKey(s.db, s.workspace, "test", "Busy");
    await s.db.query("INSERT INTO rate_buckets (key_id, bucket, second, count) SELECT $1, 'other', floor(extract(epoch FROM clock_timestamp())) + g, 25 FROM generate_series(0, 5) g", [k.id]);
    const res = await call(k.key, "GET", "/v1/actions");
    expect(res.status).toBe(429);
    expect(res.headers.get("retry-after")).toBe("1");
    expect((await error(res)).code).toBe("rate_limited");
    expect((await call(s.testKey, "GET", "/v1/actions")).status).toBe(200);
  });
});

describe("errors", () => {
  it("carries a request id on every response", async () => {
    expect((await call(s.testKey, "GET", "/v1/actions")).headers.get("warg-request-id")).toMatch(/^req_/);
    expect((await call(null, "GET", "/v1/actions")).headers.get("warg-request-id")).toMatch(/^req_/);
  });
  it("keeps internal detail out of a server error", async () => {
    await s.db.query("ALTER TABLE actions RENAME TO actions_gone");
    const res = await call(s.testKey, "GET", "/v1/actions");
    await s.db.query("ALTER TABLE actions_gone RENAME TO actions");
    expect(res.status).toBe(500);
    const body = await res.text();
    expect(body).toContain("server_error");
    expect(body).not.toMatch(/relation|actions_gone|select/i);
  });
});
