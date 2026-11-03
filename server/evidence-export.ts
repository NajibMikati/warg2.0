import { sha256 } from "@/server/core/canonical";
import { verifier, type RecordEvent } from "@/server/core/record";
import { asCaller, type Mode } from "@/server/api/auth";
import type { Db } from "@/server/db/client";

/**
 * The record, copied somewhere Warg's own database login cannot reach, so even the database's owner could not rewrite
 * history without the copy showing it. The design, and what is still needed to run it, is in docs/security/evidence-export.md.
 * Nothing calls this on a schedule yet: it waits for an S3 bucket, and the implementation of EvidenceArchive for it.
 */
export type Chain = { workspaceId: string; mode: Mode };
export type ArchivedHead = { seq: number; hash: string };
export type EvidenceBatch = {
  /** Where it goes, which also says what it holds: `record/v1/<workspace>/<mode>/<first seq>-<last seq>.ndjson`, zero padded so names sort. */
  key: string;
  /** One event per line, exactly as the API's /v1/record/events holds it, so the docs' verifier can check it. */
  body: string;
  sha256: string;
  chain: Chain;
  fromSeq: number;
  toSeq: number;
  headHash: string;
  /** The archive must refuse to delete or change it before this. */
  retainUntil: Date;
};

/** All the export knows about where the copies go. An S3 Object Lock bucket is one implementation; see the design. */
export interface EvidenceArchive {
  /** The last event already archived for this chain, read from the archive itself and not from Warg's database. */
  head(chain: Chain): Promise<ArchivedHead | null>;
  /** Writes once. "exists" means this key is already there, as when two runs overlap; nothing may be overwritten. */
  put(batch: EvidenceBatch): Promise<"written" | "exists">;
}

/** The database no longer agrees with what was archived. Someone needs to look; this is what the export is for. */
export class ArchiveMismatch extends Error {
  constructor(readonly chain: Chain, message: string) {
    super(message);
  }
}

const BATCH = 1000;
const pad = (n: number) => String(n).padStart(12, "0");
type Row = RecordEvent & { seq: unknown };

/** Copies one chain's new events, a batch at a time. Refuses to copy anything that does not follow from what is archived. */
export async function exportChain(db: Db, archive: EvidenceArchive, chain: Chain, opts: { retainDays: number; now?: Date }) {
  let head = await archive.head(chain);
  let batches = 0;
  for (;;) {
    const after = head;
    const rows = await asCaller(db, chain, async (tx) => {
      if (after) {
        const { rows: at } = await tx.query<{ hash: string }>("SELECT hash FROM record_events WHERE seq = $1", [after.seq]);
        if (at[0]?.hash !== after.hash) throw new ArchiveMismatch(chain, `Event ${after.seq} ${at[0] ? "has a different hash from" : "is missing, though it is in"} the archive.`);
      }
      return (await tx.query<Row>("SELECT workspace_id, mode, seq, id, type, subject, occurred_at, payload, prev_hash, hash FROM record_events WHERE seq > $1 ORDER BY seq LIMIT $2", [after?.seq ?? 0, BATCH])).rows;
    });
    if (!rows.length) return { batches, head };

    const events = rows.map((r) => ({ ...r, seq: Number(r.seq) }));
    const check = verifier(after ?? undefined);
    for (const e of events) check.add(e);
    const result = check.result();
    if (!result.valid) throw new ArchiveMismatch(chain, `Event ${result.first_invalid_seq} does not follow: ${result.problem}`);

    const last = events[events.length - 1]!;
    const body = `${events.map((e) => JSON.stringify(e)).join("\n")}\n`;
    const retainUntil = new Date((opts.now ?? new Date()).getTime() + opts.retainDays * 86_400_000);
    await archive.put({ key: `record/v1/${chain.workspaceId}/${chain.mode}/${pad(events[0]!.seq)}-${pad(last.seq)}.ndjson`, body, sha256: sha256(body), chain, fromSeq: events[0]!.seq, toSeq: last.seq, headHash: last.hash, retainUntil });
    head = { seq: last.seq, hash: last.hash };
    batches++;
  }
}

/** Every chain, each on its own, so one workspace's mismatch cannot stop the others being copied or go unreported. */
export async function exportAll(db: Db, archive: EvidenceArchive, opts: { retainDays: number; now?: Date }) {
  const { rows } = await db.query<{ workspace_id: string; mode: Mode }>("SELECT * FROM warg_record_chains()");
  const report = { exported: 0, mismatches: [] as { chain: Chain; problem: string }[] };
  for (const r of rows) {
    const chain = { workspaceId: r.workspace_id, mode: r.mode };
    try {
      report.exported += (await exportChain(db, archive, chain, opts)).batches;
    } catch (e) {
      if (!(e instanceof ArchiveMismatch)) throw e;
      report.mismatches.push({ chain, problem: e.message });
    }
  }
  return report;
}

/** An archive in memory, behaving as a locked bucket does: for tests, and for trying the export on a laptop. */
export function memoryArchive() {
  const objects = new Map<string, EvidenceBatch>();
  const heads = new Map<string, ArchivedHead>();
  const id = (c: Chain) => `${c.workspaceId}/${c.mode}`;
  return {
    objects,
    head: async (chain: Chain) => heads.get(id(chain)) ?? null,
    put: async (batch: EvidenceBatch) => {
      if (objects.has(batch.key)) return "exists" as const;
      objects.set(batch.key, batch);
      heads.set(id(batch.chain), { seq: batch.toSeq, hash: batch.headHash });
      return "written" as const;
    },
  } satisfies EvidenceArchive & { objects: Map<string, EvidenceBatch> };
}
