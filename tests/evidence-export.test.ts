import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createHash } from "node:crypto";
import { VERIFY_SNIPPET } from "@/content/docs-engineering";
import { ArchiveMismatch, exportAll, exportChain, memoryArchive } from "@/server/evidence-export";
import { check, setup, type Setup } from "./helpers";

let s: Setup;
beforeAll(async () => {
  s = await setup();
});
afterAll(() => s.db.close());

const chain = () => ({ workspaceId: s.workspace, mode: "test" as const });
const addEvents = async (n: number) => {
  for (let i = 0; i < n; i++) await check(s.testKey, { agent: "agt_support", action: "refund", amount: 100 + i });
};
const lines = (body: string) => body.trim().split("\n").map((l) => JSON.parse(l) as Record<string, unknown> & { seq: number; hash: string });

describe("the record's export", () => {
  it("copies a chain whole, and the docs' own verifier accepts the copy", async () => {
    await addEvents(2);
    const archive = memoryArchive();
    const now = new Date("2026-06-01T00:00:00Z");
    const { batches, head } = await exportChain(s.db, archive, chain(), { retainDays: 10, now });
    expect(batches).toBe(1);
    const [batch] = [...archive.objects.values()];
    expect(batch!.key).toMatch(/^record\/v1\/wsp_fieldstone\/test\/000000000001-\d{12}\.ndjson$/);
    expect(batch!.retainUntil.toISOString()).toBe("2026-06-11T00:00:00.000Z");
    expect(batch!.sha256).toBe(createHash("sha256").update(batch!.body).digest("hex"));
    const verifyChain = new Function("createHash", `${VERIFY_SNIPPET.replace(/^import .*$/m, "")}\nreturn verifyChain;`)(createHash) as (e: unknown[]) => { valid: boolean; head_hash?: string };
    const verdict = verifyChain(lines(batch!.body));
    expect(verdict.valid).toBe(true);
    expect(verdict.head_hash).toBe(head!.hash);
  });

  it("copies only what is new, and nothing when nothing is", async () => {
    const archive = memoryArchive();
    await exportChain(s.db, archive, chain(), { retainDays: 1 });
    expect((await exportChain(s.db, archive, chain(), { retainDays: 1 })).batches).toBe(0);
    const before = archive.objects.size;
    await addEvents(1);
    expect((await exportChain(s.db, archive, chain(), { retainDays: 1 })).batches).toBe(1);
    const newest = [...archive.objects.values()].at(-1)!;
    expect(archive.objects.size).toBe(before + 1);
    expect(lines(newest.body)[0]!.seq).toBe(newest.fromSeq);
    expect(newest.fromSeq).toBeGreaterThan(1);
  });

  it("stops when the database no longer matches the archive", async () => {
    const archive = memoryArchive();
    const { head } = await exportChain(s.db, archive, chain(), { retainDays: 1 });
    const rewritten = { ...archive, head: async () => ({ seq: head!.seq, hash: "0".repeat(64) }) };
    await expect(exportChain(s.db, rewritten, chain(), { retainDays: 1 })).rejects.toThrow(ArchiveMismatch);
    const beyond = { ...archive, head: async () => ({ seq: head!.seq + 1000, hash: "0".repeat(64) }) };
    await expect(exportChain(s.db, beyond, chain(), { retainDays: 1 })).rejects.toThrow(/missing/);
  });

  it("refuses to archive a chain that does not add up", async () => {
    const archive = memoryArchive();
    await s.db.query("ALTER TABLE record_events DISABLE TRIGGER USER");
    const { rows } = await s.db.query<{ seq: unknown }>("SELECT max(seq) AS seq FROM record_events WHERE workspace_id = $1 AND mode = 'test'", [s.workspace]);
    await s.db.query("UPDATE record_events SET subject = 'tampered' WHERE workspace_id = $1 AND mode = 'test' AND seq = $2", [s.workspace, rows[0]!.seq]);
    await s.db.query("ALTER TABLE record_events ENABLE TRIGGER USER");
    await expect(exportChain(s.db, archive, chain(), { retainDays: 1 })).rejects.toThrow(/does not follow/);
    expect(archive.objects.size).toBe(0);
    const report = await exportAll(s.db, archive, { retainDays: 1 });
    expect(report.mismatches.map((m) => m.chain.mode)).toEqual(["test"]);
    expect(report.exported).toBeGreaterThan(0);
  });
});
