import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createFirstWorkspace } from "@/server/admin";
import { mintKey } from "@/server/api/auth";
import { migrate, openLocal, setDb, type Db } from "@/server/db/client";
import { call, check } from "./helpers";

describe("production's first workspace", () => {
  let db: Db;
  const minted = mintKey("live");
  const input = { name: "Acme", ownerName: "Ada Owner", ownerEmail: "ada@acme.com", keys: [{ mode: "live" as const, hash: minted.hash, hint: minted.hint }] };
  beforeAll(async () => {
    db = await openLocal();
    await migrate(db);
    setDb(db);
  });
  afterAll(() => db.close());

  it("refuses the key itself, and anything malformed, before changing anything", async () => {
    await expect(createFirstWorkspace(db, { ...input, keys: [{ ...input.keys[0]!, hash: minted.key }] })).rejects.toThrow(/never the key/);
    await expect(createFirstWorkspace(db, { ...input, ownerEmail: "nope" })).rejects.toThrow(/valid email/);
    await expect(createFirstWorkspace(db, { ...input, keys: [] })).rejects.toThrow(/at least one key/);
    expect((await db.query("SELECT 1 FROM workspaces")).rows).toHaveLength(0);
  });
  it("creates a workspace whose key works, and keeps only the hash", async () => {
    await createFirstWorkspace(db, input);
    expect((await call(minted.key, "GET", "/v1/agents")).status).toBe(200);
    const { rows } = await db.query<{ hash: string; hint: string }>("SELECT hash, hint FROM api_keys");
    expect(rows).toEqual([{ hash: minted.hash, hint: minted.hint }]);
    expect(JSON.stringify(rows)).not.toContain(minted.key);
    expect((await check(minted.key, { agent: "agt_none", action: "refund", amount: 100 })).status).toBe(404);
  });
  it("gives the owner authority over every kind of action", async () => {
    const { rows } = await db.query<{ n: number; limited: number }>("SELECT count(*)::int AS n, count(max_amount)::int AS limited FROM authority WHERE person_id = 'usr_owner'");
    expect(rows[0]!.n).toBeGreaterThan(0);
    expect(rows[0]!.limited).toBe(0);
  });
  it("refuses to run twice", async () => {
    await expect(createFirstWorkspace(db, input)).rejects.toThrow(/already has a workspace/);
  });
});
