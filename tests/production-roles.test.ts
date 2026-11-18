import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { addPerson, createApiKey, createSession } from "@/server/admin";
import { finishSignIn, setAuthProvider, startSignIn } from "@/server/api/session-routes";
import { sweepTimeouts } from "@/server/api/approvals";
import { asCaller, DEFAULT_SCOPES } from "@/server/api/auth";
import { submitLead } from "@/server/api/contact";
import { appendEvent } from "@/server/api/ledger";
import { migrate, openLocal, setDb, type Db, type Tx } from "@/server/db/client";
import { exportAll, memoryArchive } from "@/server/evidence-export";
import { apiLoginUrl, checkApiLogin, provisionApiLogin } from "@/server/provision";
import { seedDemo } from "@/server/seed";
import { call, check } from "./helpers";

/**
 * The other tests run as a superuser, who bypasses every permission. This one runs as production does: migrations as an
 * owner who is not a superuser, as on Neon, and the API as warg_api.
 */
const WORKSPACE = "wsp_fieldstone";
const OTHER = "wsp_other";

/** One row in every table that holds activity, written as the owner, so each workspace and mode has something to hide. */
async function addActivity(db: Db, w: string, mode: string) {
  const at = "2026-01-01T00:00:00Z";
  const action = `act_${w}_${mode}`;
  const decision = `dec_${w}_${mode}`;
  await db.query(`INSERT INTO actions (workspace_id, mode, id, agent_id, type, summary, status, reason, created_at) VALUES ($1, $2, $3, 'agt_support', 'refund', 'seeded', 'approved', 'seeded', $4)`, [w, mode, action, at]);
  await db.query(`INSERT INTO decisions (workspace_id, mode, id, action_id, outcome, decided_by_kind, reason, decided_at, hash) VALUES ($1, $2, $3, $4, 'approve', 'policy', 'seeded', $5, 'seeded')`, [w, mode, decision, action, at]);
  await db.query(`INSERT INTO decision_undos (workspace_id, mode, decision_id, action_id, undone_by, undone_at, hash) VALUES ($1, $2, $3, $4, 'usr_maya', $5, 'seeded')`, [w, mode, decision, action, at]);
  await db.query(`INSERT INTO questions (workspace_id, mode, id, action_id, agent_id, question, asked_by, asked_at) VALUES ($1, $2, $3, $4, 'agt_support', 'seeded?', 'usr_maya', $5)`, [w, mode, `qst_${w}_${mode}`, action, at]);
  await db.query(`INSERT INTO idempotency_keys (workspace_id, mode, key, request_hash) VALUES ($1, $2, 'seeded', 'seeded')`, [w, mode]);
  await db.query(`INSERT INTO replay_runs (workspace_id, mode, id, source, created_by, actions, skipped, policies) VALUES ($1, $2, 'rpl_seed', 'file', 'usr_maya', 1, 0, '[]'::jsonb)`, [w, mode]);
  await db.query(`INSERT INTO replay_items (workspace_id, mode, run_id, seq, occurred_at, agent_id, action, outcome, reason, why) VALUES ($1, $2, 'rpl_seed', 1, $3, 'agt_support', 'refund', 'approve', 'seeded', '[]'::jsonb)`, [w, mode, at]);
  await db.query(`INSERT INTO tasks (workspace_id, mode, id, name, bar, fields, created_by) VALUES ($1, $2, 'tsk_seed', 'seeded', 0.9, '[]'::jsonb, 'usr_maya')`, [w, mode]);
  await db.query(`INSERT INTO cases (workspace_id, mode, id, task_id, external_id, source) VALUES ($1, $2, 'cas_seed', 'tsk_seed', 'seeded', 'past')`, [w, mode]);
  await db.query(`INSERT INTO holds (workspace_id, mode, id, task_id, case_id, step_no, step) VALUES ($1, $2, 'hld_seed', 'tsk_seed', 'cas_seed', 1, '{}'::jsonb)`, [w, mode]);
  await db.query(`INSERT INTO shadow_runs (workspace_id, mode, id, task_id, name, starts_at, ends_at, created_by) VALUES ($1, $2, 'run_seed', 'tsk_seed', 'seeded', now(), now() + interval '3 days', 'usr_maya')`, [w, mode]);
  await db.query(`INSERT INTO mcp_proxies (workspace_id, mode, task_id, upstream_url, updated_by) VALUES ($1, $2, 'tsk_seed', 'https://mcp.example.com', 'usr_maya')`, [w, mode]);
  await db.query(`INSERT INTO payment_connections (workspace_id, mode, id, system, secret_sealed, hint, created_by) VALUES ($1, $2, $3, 'stripe', 'sealed', 'whsec_…seed', 'usr_maya')`, [w, mode, `con_${w}_${mode}`]);
  await db.query(`INSERT INTO payment_events (workspace_id, mode, id, connection_id, external_id, type, ref, amount, currency, status, occurred_at) VALUES ($1, $2, 'pev_seed', $3, 'evt_seed', 'refund.created', 're_seed', 100, 'usd', 'succeeded', $4)`, [w, mode, `con_${w}_${mode}`, at]);
  await db.query(`INSERT INTO money_explanations (workspace_id, mode, id, check_id, note, explained_by, explained_at) VALUES ($1, $2, 'mex_seed', 'stripe:re_seed', 'seeded', 'usr_maya', $3)`, [w, mode, at]);
  await asCaller(db, { workspaceId: w, mode: mode as "test" | "live" }, (tx) => appendEvent(tx, { workspaceId: w, mode: mode as "test" | "live" }, { type: "seeded", subject: action, occurredAt: new Date(at), payload: {} }));
}

describe("the logins production uses", () => {
  let db: Db;
  let testKey: string;
  let session: string;
  let managerKey: string;
  beforeAll(async () => {
    db = await openLocal();
    await db.query("CREATE ROLE neondb_owner LOGIN CREATEROLE CREATEDB NOSUPERUSER");
    await db.query("GRANT ALL ON SCHEMA public TO neondb_owner");
    await db.query("SET ROLE neondb_owner");
    await migrate(db);
    const workspace = await seedDemo(db);
    testKey = (await createApiKey(db, workspace, "test", "Test")).key;
    session = (await createSession(db, workspace, "usr_maya", "test")).token;
    managerKey = (await createApiKey(db, workspace, "test", "Manager", [...DEFAULT_SCOPES, "keys:write"])).key;
    await addPerson(db, workspace, { id: "usr_solo", name: "Solo Admin", email: "solo@fieldstone.test", role: "admin", authority: { refund: null } });
    await seedDemo(db, OTHER, "Other Co");
    await db.query(`INSERT INTO workspace_settings (workspace_id) VALUES ('${WORKSPACE}'), ('${OTHER}')`);
    for (const w of [WORKSPACE, OTHER]) for (const mode of ["test", "live"]) await addActivity(db, w, mode);
    await provisionApiLogin(db);
    await db.query("SET ROLE warg_api");
    setDb(db);
  });
  afterAll(() => db.close());

  it("passes its own checks", async () => {
    const findings = await checkApiLogin(db);
    expect(findings.filter((f) => !f.ok && !/take turns/.test(f.name))).toEqual([]);
  });

  it("makes a check and records it", async () => {
    const res = await check(testKey, { agent: "agt_support", action: "refund", amount: 8600, customer: "cus_7HX2Q" }, { "Idempotency-Key": "roles-1" });
    expect(res.status).toBeLessThan(300);
    const verify = await call(testKey, "GET", "/v1/record/verify");
    expect(((await verify.json()) as { valid: boolean }).valid).toBe(true);
  });

  it("signs a person in and reads the queue", async () => {
    const res = await call(session, "GET", "/v1/queue");
    expect(res.status).toBe(200);
  });

  it("saves a contact form", async () => {
    const res = await submitLead(new Request("http://warg.test/api/contact", { method: "POST", headers: { origin: "http://warg.test", host: "warg.test" }, body: JSON.stringify({ name: "Sam", email: "sam@acme.com" }) }), undefined);
    expect(res.status).toBe(200);
  });

  it("runs the timeout sweep", async () => {
    await expect(sweepTimeouts()).resolves.toMatchObject({ skipped: expect.any(Number) });
  });

  it("rotates and revokes a key, which no other part of this login can touch", async () => {
    const list = await call(managerKey, "GET", "/v1/keys");
    expect(list.status).toBe(200);
    const target = ((await list.json()) as { data: { id: string; name: string }[] }).data.find((k) => k.name === "Test")!;
    const rotated = await call(managerKey, "POST", `/v1/keys/${target.id}/rotate`, { overlap_minutes: 5 });
    expect(rotated.status).toBe(201);
    const fresh = (await rotated.json()) as { id: string; key: string };
    expect((await call(fresh.key, "GET", "/v1/record/verify")).status).toBe(200);
    expect((await call(managerKey, "POST", `/v1/keys/${fresh.id}/revoke`)).status).toBe(200);
    expect((await call(fresh.key, "GET", "/v1/record/verify")).status).toBe(401);
    await expect(db.query("INSERT INTO api_keys (id, workspace_id, mode, name, hint, hash, scopes) VALUES ('k', 'w', 'test', 'n', 'h', 'x', '{}')")).rejects.toThrow(/permission denied/);
  });

  it("exports the record, using only what this login may do", async () => {
    const archive = memoryArchive();
    const report = await exportAll(db, archive, { retainDays: 1 });
    expect(report.mismatches).toEqual([]);
    expect(report.exported).toBeGreaterThan(0);
    expect(archive.objects.size).toBeGreaterThanOrEqual(4);
  });

  it("takes a chosen password only if it is safe to put in SQL and a URL", async () => {
    await db.query("SET ROLE neondb_owner");
    try {
      for (const bad of ["short", `${"a".repeat(32)}'; DROP ROLE warg_app; --`, `${"a".repeat(32)} b`]) await expect(provisionApiLogin(db, bad)).rejects.toThrow(/at least 32/);
      await expect(provisionApiLogin(db, "a-Safe_password-of-more-than-32-chars")).resolves.toBe("a-Safe_password-of-more-than-32-chars");
    } finally {
      await db.query("SET ROLE warg_api");
    }
  });

  it("cannot be another login", async () => {
    const { rows } = await db.query<{ ok: boolean }>("SELECT pg_has_role('warg_api', 'neondb_owner', 'MEMBER') AS ok");
    expect(rows[0]!.ok).toBe(false);
  });

  describe("workspace isolation, on every table holding a workspace's data", () => {
    /** Read from the catalog, which this login can see whatever its grants, so a new table must be added here or this fails. */
    const tenantTables = () => db.query<{ name: string }>("SELECT c.relname AS name FROM pg_attribute a JOIN pg_class c ON c.oid = a.attrelid WHERE a.attname = 'workspace_id' AND NOT a.attisdropped AND c.relkind = 'r' AND c.relnamespace = 'public'::regnamespace ORDER BY name").then((r) => r.rows.map((x) => x.name));
    const asA = <T>(fn: (tx: Tx) => Promise<T>, mode: "test" | "live" = "test") => asCaller(db, { workspaceId: WORKSPACE, mode }, fn);
    // payment_connections' sealed secret is out of the request's reach, so its rows are read without it.
    const columns = (table: string) => (table === "payment_connections" ? "workspace_id, mode, id" : "*");
    const sees = (table: string, mode: "test" | "live" = "test") => asA(async (tx) => (await tx.query<{ workspace_id: string; mode?: string }>(`SELECT ${columns(table)} FROM ${table}`)).rows, mode);
    const SEEN_PER_MODE = ["actions", "decisions", "decision_undos", "questions", "record_events", "idempotency_keys", "replay_runs", "replay_items", "payment_connections", "payment_events", "money_explanations", "tasks", "cases", "holds", "mcp_proxies", "shadow_runs"];
    const SEEN_BY_WORKSPACE = ["agents", "authority", "people", "policies", "policy_versions", "workspace_settings"];
    const NO_ACCESS = ["api_keys", "sessions"];

    it("knows every such table", async () => {
      expect(await tenantTables()).toEqual([...SEEN_PER_MODE, ...SEEN_BY_WORKSPACE, ...NO_ACCESS].sort());
    });

    it.each([...SEEN_PER_MODE, ...SEEN_BY_WORKSPACE])("%s has row level security, and workspace A sees only A", async (table) => {
      const { rows } = await db.query<{ relrowsecurity: boolean }>("SELECT relrowsecurity FROM pg_class WHERE oid = $1::regclass", [table]);
      expect(rows[0]!.relrowsecurity).toBe(true);
      const mine = await sees(table);
      expect(mine.length).toBeGreaterThan(0);
      expect(mine.filter((r) => r.workspace_id !== WORKSPACE)).toEqual([]);
    });

    it.each([...SEEN_PER_MODE, ...SEEN_BY_WORKSPACE])("%s shows nothing when no workspace is set", async (table) => {
      expect((await db.query(`SELECT 1 FROM ${table}`)).rows).toEqual([]);
    });

    it.each(SEEN_PER_MODE)("%s keeps test and live apart", async (table) => {
      expect((await sees(table, "test")).every((r) => r.mode === "test")).toBe(true);
      const live = await sees(table, "live");
      expect(live.length).toBeGreaterThan(0);
      expect(live.every((r) => r.mode === "live")).toBe(true);
    });

    it.each(NO_ACCESS)("%s is refused outright, with or without a workspace", async (table) => {
      await expect(asA((tx) => tx.query(`SELECT * FROM ${table}`))).rejects.toThrow(/permission denied/);
      await expect(db.query(`SELECT * FROM ${table}`)).rejects.toThrow(/permission denied/);
    });

    it.each(["workspaces", "rate_buckets", "lead_rate", "leads", "schema_migrations"])("%s, which holds no workspace_id, is refused outright too", async (table) => {
      await expect(asA((tx) => tx.query(`SELECT * FROM ${table}`))).rejects.toThrow(/permission denied/);
    });

    it.each([...SEEN_PER_MODE, ...SEEN_BY_WORKSPACE])("%s lets A change or delete nothing of B's", async (table) => {
      const hit = async (sql: string) => {
        try {
          return (await asA((tx) => tx.query(sql))).rows.length;
        } catch (e) {
          expect((e as Error).message).toMatch(/permission denied/);
          return 0;
        }
      };
      expect(await hit(`DELETE FROM ${table} WHERE workspace_id = '${OTHER}' RETURNING 1`)).toBe(0);
      const column = table === "actions" ? "reason" : table === "questions" ? "answer" : table === "agents" ? "model" : table === "people" ? "delegate_until" : table === "idempotency_keys" ? "request_hash" : table === "payment_connections" ? "last_event_at" : undefined;
      if (column) expect(await hit(`UPDATE ${table} SET ${column} = ${column} WHERE workspace_id = '${OTHER}' RETURNING 1`)).toBe(0);
    });

    it("A cannot add a row under B's name", async () => {
      await expect(asA((tx) => tx.query(`INSERT INTO idempotency_keys (workspace_id, mode, key, request_hash) VALUES ('${OTHER}', 'test', 'planted', 'x')`))).rejects.toThrow(/row-level security/);
      await expect(asA((tx) => tx.query(`INSERT INTO actions (workspace_id, mode, id, agent_id, type, summary, status, reason, created_at) VALUES ('${OTHER}', 'test', 'act_planted', 'agt_support', 'refund', 'x', 'approved', 'x', now())`))).rejects.toThrow(/row-level security/);
      await expect(asA((tx) => tx.query(`INSERT INTO record_events (workspace_id, mode, seq, id, type, subject, occurred_at, payload, prev_hash, hash) VALUES ('${OTHER}', 'test', 999, 'evt_planted', 'x', 'x', 'x', '{}', 'x', 'x')`))).rejects.toThrow(/row-level security/);
    });

    it("B's action is a 404 through the API", async () => {
      expect((await call(testKey, "GET", `/v1/actions/act_${OTHER}_test`)).status).toBe(404);
      expect((await call(testKey, "GET", `/v1/actions/act_${WORKSPACE}_test`)).status).toBe(200);
    });
  });

  describe("the evidence chain, for the API's login", () => {
    const EVIDENCE = ["record_events", "decisions", "policy_versions", "decision_undos"];
    const own = <T>(fn: (tx: Tx) => Promise<T>) => asCaller(db, { workspaceId: WORKSPACE, mode: "test" }, fn);

    it.each(EVIDENCE)("%s refuses UPDATE, DELETE and TRUNCATE, even on its own rows", async (table) => {
      expect((await own((tx) => tx.query(`SELECT 1 FROM ${table}`))).rows.length).toBeGreaterThan(0);
      for (const sql of [`UPDATE ${table} SET workspace_id = workspace_id`, `DELETE FROM ${table}`, `TRUNCATE ${table}`]) {
        await expect(own((tx) => tx.query(sql)), sql).rejects.toThrow(/permission denied/);
        await expect(db.query(sql), sql).rejects.toThrow(/permission denied/);
      }
    });

    it.each(EVIDENCE)("%s refuses them from its owner as well, by trigger", async (table) => {
      await db.query("SET ROLE neondb_owner");
      try {
        for (const sql of [`UPDATE ${table} SET workspace_id = workspace_id`, `DELETE FROM ${table}`, `TRUNCATE ${table}`]) await expect(db.query(sql), sql).rejects.toThrow(/append only|cannot truncate a table referenced/);
      } finally {
        await db.query("SET ROLE warg_api");
      }
    });

    it("the record still verifies after all of that", async () => {
      const verify = await call(testKey, "GET", "/v1/record/verify");
      expect(((await verify.json()) as { valid: boolean }).valid).toBe(true);
    });
  });

  it("signs a person in through WorkOS, and that admin connects an agent, with this login's rights alone", async () => {
    setAuthProvider({ authorizationUrl: ({ state }) => `https://auth.test/?state=${state}`, exchange: async () => ({ userId: "user_solo", email: "solo@fieldstone.test", emailVerified: true, sessionId: "sid_1" }), logoutUrl: () => "", ssoOrganization: async () => null, sendCode: async () => {}, verifyCode: async () => { throw new Error("unused"); } });
    const out = await startSignIn(new Request("http://warg.test/auth/login"));
    const state = /state=([^&]+)/.exec(out.headers.get("location")!)![1]!;
    const back = await finishSignIn(new Request(`http://warg.test/auth/callback?code=c&state=${state}`, { headers: { Cookie: out.headers.getSetCookie()[0]!.split(";")[0]! } }));
    setAuthProvider(null);
    expect(back.headers.get("location")).toBe("/overview");
    const token = /warg_session=(ws_[^;]+)/.exec(back.headers.getSetCookie().join("\n"))![1]!;
    const made = await call(token, "POST", "/v1/agents", { name: "Roles agent", vendor: "sierra", limits: { refund: 10000 } });
    expect(made.status).toBe(201);
    const signedUp = await db.query<{ outcome: string }>("SELECT warg_sign_up('user_n', 'n@new.test', 'New', 'wsp_new', 'New Co', ARRAY['refund'], 'ses_new', 'hash_new', 1, NULL) AS outcome");
    expect(signedUp.rows[0]!.outcome).toBe("ok");
    await expect(db.query("UPDATE people SET auth_user_id = 'x'")).rejects.toThrow(/permission denied/);
    await expect(db.query("SELECT * FROM sessions")).rejects.toThrow(/permission denied/);
  });

  it("gets a connection string through Neon's pooler", () => {
    const url = new URL(apiLoginUrl("postgresql://neondb_owner:secret@ep-cool-1234.us-east-2.aws.neon.tech/neondb?sslmode=require", "abc"));
    expect(url.username).toBe("warg_api");
    expect(url.password).toBe("abc");
    expect(url.hostname).toBe("ep-cool-1234-pooler.us-east-2.aws.neon.tech");
    expect(url.search).toBe("?sslmode=require");
  });
});
