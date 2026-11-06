import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { addPerson, createApiKey, createSession, createWorkspace, setRole } from "@/server/admin";
import { DEFAULT_SCOPES, SCOPES } from "@/server/api/auth";
import { allDocs } from "@/content/docs-nav";
import { call, check, setup, type Setup } from "./helpers";

let s: Setup;
let manager: { id: string; key: string };
beforeAll(async () => {
  s = await setup();
  manager = await createApiKey(s.db, s.workspace, "test", "Manager", [...DEFAULT_SCOPES, "keys:write"]);
});
afterAll(() => s.db.close());

const refund = { agent: "agt_support", action: "refund", amount: 100 };
const fresh = (scopes: readonly (typeof SCOPES)[number][] = ["checks:write"], mode: "test" | "live" = "test", workspace?: string) => createApiKey(s.db, workspace ?? s.workspace, mode, "Agent", scopes);
const rotate = async (id: string, body?: unknown, key = manager.key) => {
  const res = await call(key, "POST", `/v1/keys/${id}/rotate`, body);
  return { res, body: (await res.json()) as Record<string, any> }; // eslint-disable-line @typescript-eslint/no-explicit-any
};
const code = async (res: Response) => ((await res.json()) as { error: { code: string } }).error.code;
const events = async (type: string, subject: string) => (await s.db.query("SELECT payload FROM record_events WHERE type = $1 AND subject = $2", [type, subject])).rows;

describe("who can manage keys", () => {
  it("a new key cannot unless it was created to", async () => {
    expect(DEFAULT_SCOPES).not.toContain("keys:write");
    const plain = await createApiKey(s.db, s.workspace, "test", "Everything by default");
    for (const [m, p] of [["GET", "/v1/keys"], ["POST", `/v1/keys/${plain.id}/rotate`], ["POST", `/v1/keys/${plain.id}/revoke`]] as const) {
      const res = await call(plain.key, m, p);
      expect(res.status, p).toBe(403);
    }
    expect((await check(plain.key, refund)).status).toBe(200);
  });
  it("a signed-in member cannot", async () => {
    const { token } = await createSession(s.db, s.workspace, "usr_maya", "test");
    for (const [m, p] of [["GET", "/v1/keys"], ["POST", `/v1/keys/${manager.id}/rotate`], ["POST", `/v1/keys/${manager.id}/revoke`]] as const) {
      const res = await call(token, m, p);
      expect(res.status, p).toBe(403);
      expect(await code(res)).toBe("forbidden");
    }
  });
  it("an owner or admin signed in can, in their own workspace and mode only", async () => {
    await addPerson(s.db, s.workspace, { id: "usr_ops", name: "Ops Owner", email: "ops@fieldstone.test", role: "owner" });
    const { token } = await createSession(s.db, s.workspace, "usr_ops", "test");
    const listed = (await (await call(token, "GET", "/v1/keys")).json()) as { data: { id: string; mode: string }[] };
    expect(listed.data.map((k) => k.id)).toContain(manager.id);
    expect(new Set(listed.data.map((k) => k.mode))).toEqual(new Set(["test"]));

    const target = await fresh();
    const res = await call(token, "POST", `/v1/keys/${target.id}/revoke`);
    expect(res.status).toBe(200);
    expect((await check(target.key, refund)).status).toBe(401);

    const live = await fresh(["checks:write"], "live");
    expect((await call(token, "POST", `/v1/keys/${live.id}/revoke`)).status).toBe(404);
    const other = await createWorkspace(s.db, "Elsewhere");
    const theirs = await fresh(["checks:write"], "test", other);
    expect((await call(token, "POST", `/v1/keys/${theirs.id}/revoke`)).status).toBe(404);
    expect((await s.db.query("SELECT revoked_at FROM api_keys WHERE id = $1", [theirs.id])).rows[0]).toEqual({ revoked_at: null });
  });
  it("taking the role away stops it on the next request", async () => {
    await addPerson(s.db, s.workspace, { id: "usr_temp", name: "Temp Admin", email: "temp@fieldstone.test", role: "admin" });
    const { token } = await createSession(s.db, s.workspace, "usr_temp", "test");
    expect((await call(token, "GET", "/v1/keys")).status).toBe(200);
    await setRole(s.db, s.workspace, "usr_temp", "member");
    expect((await call(token, "GET", "/v1/keys")).status).toBe(403);
  });
  it("a test key cannot reach a live key, and neither can another workspace's", async () => {
    const live = await fresh(["checks:write"], "live");
    expect((await rotate(live.id)).res.status).toBe(404);
    expect((await call(manager.key, "POST", `/v1/keys/${live.id}/revoke`)).status).toBe(404);
    expect((await check(live.key, refund)).status).toBe(200);

    const other = await createWorkspace(s.db, "Other");
    const theirs = await fresh(["keys:write"], "test", other);
    const mine = await fresh();
    expect((await rotate(mine.id, undefined, theirs.key)).res.status).toBe(404);
    expect((await call(theirs.key, "POST", `/v1/keys/${mine.id}/revoke`)).status).toBe(404);
    const listed = (await (await call(theirs.key, "GET", "/v1/keys")).json()) as { data: { id: string }[] };
    expect(listed.data.map((k) => k.id)).toEqual([theirs.id]);
  });
});

describe("listing keys", () => {
  it("shows hints and never a key or its hash", async () => {
    const k = await fresh();
    const res = await call(manager.key, "GET", "/v1/keys");
    const text = await res.text();
    expect(res.status).toBe(200);
    expect(text).toContain(k.id);
    expect(text).toContain(k.hint);
    expect(text).not.toContain(k.key);
    const { rows } = await s.db.query<{ hash: string }>("SELECT hash FROM api_keys WHERE id = $1", [k.id]);
    expect(text).not.toContain(rows[0]!.hash);
  });
  it("cannot be read by the request role except through the door", async () => {
    await expect(s.db.transaction(async (tx) => {
      await tx.query("SET LOCAL ROLE warg_app");
      await tx.query("SELECT 1 FROM api_keys");
    })).rejects.toThrow(/permission denied/);
  });
  it("the door gives nothing to a hash that is not a live manager's", async () => {
    const plain = await fresh();
    const hash = (await s.db.query<{ hash: string }>("SELECT hash FROM api_keys WHERE id = $1", [plain.id])).rows[0]!.hash;
    for (const h of [hash, "not-a-hash"]) {
      expect((await s.db.query("SELECT * FROM warg_list_keys($1)", [h])).rows).toEqual([]);
      expect((await s.db.query("SELECT * FROM warg_revoke_key($1, $2)", [h, plain.id])).rows).toEqual([]);
      expect((await s.db.query("SELECT * FROM warg_rotate_key($1, $2, 'key_x', 'hint', 'planted', 0)", [h, plain.id])).rows).toEqual([]);
    }
    expect((await check(plain.key, refund)).status).toBe(200);
    expect((await s.db.query("SELECT 1 FROM api_keys WHERE hash = 'planted'")).rows).toEqual([]);
  });
});

describe("rotating a key", () => {
  it("returns a working replacement once, with the same name and scopes, and stores only its hash", async () => {
    const old = await fresh(["checks:write", "records:read"]);
    const { res, body } = await rotate(old.id);
    expect(res.status).toBe(201);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect(body.key).toMatch(/^wk_test_[A-Za-z0-9]{32}$/);
    expect(body).toMatchObject({ name: "Agent", mode: "test", scopes: ["checks:write", "records:read"], replaces: { id: old.id } });
    expect((await check(body.key, refund)).status).toBe(200);
    const { rows } = await s.db.query("SELECT * FROM api_keys WHERE id = $1", [body.id]);
    expect(JSON.stringify(rows)).not.toContain(body.key);
    expect(JSON.stringify(await s.db.query("SELECT * FROM record_events WHERE subject = $1", [old.id]))).not.toContain(body.key);
  });
  it("ends the old key at once by default", async () => {
    const old = await fresh();
    await rotate(old.id);
    expect((await check(old.key, refund)).status).toBe(401);
  });
  it("keeps the old key for the overlap asked for, and not after", async () => {
    const old = await fresh();
    const { body } = await rotate(old.id, { overlap_minutes: 60 });
    expect(Date.parse(body.replaces.ends_at)).toBeGreaterThan(Date.now() + 59 * 60_000);
    expect((await check(old.key, refund)).status).toBe(200);
    expect((await check(body.key, refund)).status).toBe(200);
    await s.db.query("UPDATE api_keys SET expires_at = now() - interval '1 second' WHERE id = $1", [old.id]);
    expect((await check(old.key, refund)).status).toBe(401);
    expect((await check(body.key, refund)).status).toBe(200);
  });
  it("a leak during the overlap can still be stopped", async () => {
    const old = await fresh();
    await rotate(old.id, { overlap_minutes: 60 });
    expect((await call(manager.key, "POST", `/v1/keys/${old.id}/revoke`)).status).toBe(200);
    expect((await check(old.key, refund)).status).toBe(401);
  });
  it("happens once: a retry makes no second replacement", async () => {
    const old = await fresh();
    const first = await rotate(old.id, { overlap_minutes: 60 });
    const again = await rotate(old.id, { overlap_minutes: 60 });
    expect(again.res.status).toBe(409);
    expect(again.body.error.code).toBe("key_ended");
    expect((await s.db.query("SELECT 1 FROM api_keys WHERE id = $1", [first.body.id])).rows.length).toBe(1);
    const count = (await s.db.query<{ n: number }>("SELECT count(*)::int AS n FROM api_keys WHERE replaced_by IS NOT NULL AND id = $1", [old.id])).rows[0]!.n;
    expect(count).toBe(1);
    expect(await events("key.rotated", old.id)).toHaveLength(1);
  });
  it("refuses a revoked key", async () => {
    const old = await fresh();
    await call(manager.key, "POST", `/v1/keys/${old.id}/revoke`);
    const res = await call(manager.key, "POST", `/v1/keys/${old.id}/rotate`);
    expect(res.status).toBe(409);
    expect(await code(res)).toBe("key_ended");
  });
  it.each([[{ overlap_minutes: -1 }], [{ overlap_minutes: 1.5 }], [{ overlap_minutes: 7 * 24 * 60 + 1 }], [{ overlap: 5 }]])("refuses %j and leaves the key alone", async (bad) => {
    const old = await fresh();
    const res = await call(manager.key, "POST", `/v1/keys/${old.id}/rotate`, bad);
    expect(res.status).toBe(400);
    expect((await check(old.key, refund)).status).toBe(200);
  });
  it("goes on the record, which still verifies", async () => {
    const old = await fresh();
    const { body } = await rotate(old.id);
    const [event] = await events("key.rotated", old.id);
    expect(event!.payload).toMatchObject({ key_id: manager.id, replaced_by: body.id, overlap_minutes: 0 });
    const verify = (await (await call(manager.key, "GET", "/v1/record/verify")).json()) as { valid: boolean };
    expect(verify.valid).toBe(true);
  });
  it("lets a manager rotate itself, and the old one then stops", async () => {
    const self = await fresh(["keys:write"]);
    const { res, body } = await rotate(self.id, undefined, self.key);
    expect(res.status).toBe(201);
    expect((await call(self.key, "GET", "/v1/keys")).status).toBe(401);
    expect((await call(body.key, "GET", "/v1/keys")).status).toBe(200);
  });
});

describe("revoking a key", () => {
  it("stops it on the next request, and repeating it records nothing new", async () => {
    const k = await fresh();
    const first = await call(manager.key, "POST", `/v1/keys/${k.id}/revoke`);
    expect(first.status).toBe(200);
    const stopped = ((await first.json()) as { revoked_at: string }).revoked_at;
    expect((await check(k.key, refund)).status).toBe(401);
    const second = await call(manager.key, "POST", `/v1/keys/${k.id}/revoke`);
    expect(((await second.json()) as { revoked_at: string }).revoked_at).toBe(stopped);
    expect(await events("key.revoked", k.id)).toHaveLength(1);
  });
  it("answers 404 for a key that does not exist", async () => {
    const res = await call(manager.key, "POST", "/v1/keys/key_nope/revoke");
    expect(res.status).toBe(404);
  });
});

describe("the docs", () => {
  it("describe these calls", () => {
    const text = JSON.stringify(allDocs.find((d) => d.slug === "api/authentication")!.blocks);
    for (const p of ["GET /v1/keys", "POST /v1/keys/{id}/rotate", "POST /v1/keys/{id}/revoke", "overlap_minutes", "keys:write"]) expect(text).toContain(p);
  });
});
