import { newId } from "@/server/core/ids";
import { GENESIS, hashEvent, verifier, type RecordEvent } from "@/server/core/record";
import type { Tx } from "@/server/db/client";
import type { Caller } from "./auth";

/**
 * Adds one event to the record, inside the caller's transaction, so the event and the change it describes commit
 * together or not at all. Writers to one chain take turns on a lock held until commit, so no two events can claim the
 * same place. Different workspaces never wait for each other.
 */
export async function appendEvent(tx: Tx, caller: Pick<Caller, "workspaceId" | "mode">, event: { type: string; subject: string; occurredAt: Date; payload: unknown }) {
  await tx.query("SELECT pg_advisory_xact_lock(hashtextextended($1, 0))", [`record:${caller.workspaceId}:${caller.mode}`]);
  const { rows } = await tx.query<{ seq: unknown; hash: string }>("SELECT seq, hash FROM record_events WHERE workspace_id = $1 AND mode = $2 ORDER BY seq DESC LIMIT 1", [caller.workspaceId, caller.mode]);
  const prevHash = rows[0]?.hash ?? GENESIS;
  const seq = Number(rows[0]?.seq ?? 0) + 1;
  // Through JSON and back, so what is hashed is exactly what jsonb will hold and return.
  const payload = JSON.parse(JSON.stringify(event.payload)) as unknown;
  const content = { workspace_id: caller.workspaceId, mode: caller.mode, seq, id: newId("evt"), type: event.type, subject: event.subject, occurred_at: event.occurredAt.toISOString(), payload };
  const hash = hashEvent(prevHash, content);
  await tx.query("INSERT INTO record_events (workspace_id, mode, seq, id, type, subject, occurred_at, payload, prev_hash, hash) VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9, $10)", [content.workspace_id, content.mode, seq, content.id, content.type, content.subject, content.occurred_at, JSON.stringify(payload), prevHash, hash]);
  return { seq, hash };
}

const PAGE = 500;

/** Rechecks the whole chain from its first event, a page at a time. */
export async function verifyRecord(tx: Tx, caller: Pick<Caller, "workspaceId" | "mode">) {
  const v = verifier();
  let after = 0;
  for (;;) {
    const { rows } = await tx.query<RecordEvent & { seq: unknown }>("SELECT workspace_id, mode, seq, id, type, subject, occurred_at, payload, prev_hash, hash FROM record_events WHERE workspace_id = $1 AND mode = $2 AND seq > $3 ORDER BY seq LIMIT $4", [caller.workspaceId, caller.mode, after, PAGE]);
    for (const r of rows) v.add({ ...r, seq: Number(r.seq) });
    if (rows.length < PAGE) return v.result();
    after = Number(rows[rows.length - 1]!.seq);
  }
}
