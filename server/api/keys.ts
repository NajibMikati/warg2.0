import { z } from "zod";
import { newId } from "@/server/core/ids";
import { asCaller, authenticate, mintKey, type Caller } from "./auth";
import { parse, readJson } from "./checks";
import { ApiError, endpoint, json } from "./http";
import { appendEvent } from "./ledger";

type IdCtx = { params: Promise<{ id: string }> };
type KeyRow = { key_id: string; key_name: string; key_mode: string; key_hint: string; key_scopes: string[]; key_created_at: unknown; key_last_used_at: unknown; key_revoked_at: unknown; key_expires_at: unknown; key_replaced_by: string | null };

const iso = (v: unknown) => (v ? new Date(v as string).toISOString() : null);
const formatKey = (r: KeyRow) => ({ id: r.key_id, object: "api_key", name: r.key_name, mode: r.key_mode, hint: r.key_hint, scopes: r.key_scopes, created_at: iso(r.key_created_at), last_used_at: iso(r.key_last_used_at), revoked_at: iso(r.key_revoked_at), expires_at: iso(r.key_expires_at), replaced_by: r.key_replaced_by });

/** A week is long enough for any deploy, and short enough that a forgotten overlap still ends. */
const MAX_OVERLAP_MINUTES = 7 * 24 * 60;
const rotateBody = z.strictObject({ overlap_minutes: z.number({ error: "overlap_minutes must be a whole number of minutes." }).int("overlap_minutes must be a whole number of minutes.").min(0, "overlap_minutes cannot be negative.").max(MAX_OVERLAP_MINUTES, `overlap_minutes can be at most ${MAX_OVERLAP_MINUTES}, one week.`).optional() });

/**
 * A key with keys:write, or an owner or admin signed in: authenticate has checked the scope, and the door checks the hash
 * again itself, so a role taken away a moment ago already counts.
 */
const managerHash = (caller: Caller) => {
  if (!caller.keyHash) throw new ApiError("forbidden", "Only an API key with the `keys:write` scope, or an owner or admin, can do this.");
  return caller.keyHash;
};

export const listKeys = endpoint(async (req: Request) => {
  const { db, caller } = await authenticate(req, "keys:write", "other");
  const rows = await asCaller(db, caller, async (tx) => (await tx.query<KeyRow>("SELECT * FROM warg_list_keys($1)", [managerHash(caller)])).rows);
  return json({ object: "list", data: rows.map(formatKey) });
});

/**
 * Replaces a key. The new one is in this response and nowhere else, so this cannot use an idempotency key, which would
 * have to store the response. A retry gets `key_ended` instead of a second replacement.
 */
export const rotateKey = endpoint(async (req: Request, ctx: IdCtx) => {
  const { db, caller } = await authenticate(req, "keys:write", "other");
  const { id } = await ctx.params;
  const { overlap_minutes: overlap = 0 } = parse(rotateBody, (await req.clone().text()) ? await readJson(req) : {});
  const { key, hash, hint } = mintKey(caller.mode);
  const newKeyId = newId("key");
  const row = await asCaller(db, caller, async (tx) => {
    type RotateRow = { outcome: "rotated" | "ended"; old_hint: string; old_ends_at: unknown; new_name: string; new_scopes: string[]; new_created_at: unknown };
    const out = (await tx.query<RotateRow>("SELECT * FROM warg_rotate_key($1, $2, $3, $4, $5, $6)", [managerHash(caller), id, newKeyId, hint, hash, overlap])).rows[0];
    if (!out) throw new ApiError("not_found", `No key ${id} in this workspace.`);
    if (out.outcome === "ended") throw new ApiError("key_ended", "This key was already revoked or replaced. Rotate its replacement, or use another key.");
    await appendEvent(tx, caller, { type: "key.rotated", subject: id, occurredAt: new Date(), payload: { key_id: caller.keyId, replaced_by: newKeyId, hint: out.old_hint, new_hint: hint, overlap_minutes: overlap } });
    return out;
  });
  return json({ id: newKeyId, object: "api_key", name: row.new_name, mode: caller.mode, hint, scopes: row.new_scopes, created_at: iso(row.new_created_at), last_used_at: null, revoked_at: null, expires_at: null, replaced_by: null, key, replaces: { id, ends_at: iso(row.old_ends_at) } }, 201);
});

/** Stops a key on its next request, and ends any overlap it was in. Revoking it twice is fine, and is recorded once. */
export const revokeKey = endpoint(async (req: Request, ctx: IdCtx) => {
  const { db, caller } = await authenticate(req, "keys:write", "other");
  const { id } = await ctx.params;
  const row = await asCaller(db, caller, async (tx) => {
    type RevokeRow = { key_id: string; key_hint: string; key_revoked_at: unknown; changed: boolean };
    const out = (await tx.query<RevokeRow>("SELECT * FROM warg_revoke_key($1, $2)", [managerHash(caller), id])).rows[0];
    if (!out) throw new ApiError("not_found", `No key ${id} in this workspace.`);
    if (out.changed) await appendEvent(tx, caller, { type: "key.revoked", subject: id, occurredAt: new Date(), payload: { key_id: caller.keyId, hint: out.key_hint } });
    return out;
  });
  return json({ id: row.key_id, object: "api_key", hint: row.key_hint, revoked_at: iso(row.key_revoked_at) });
});
