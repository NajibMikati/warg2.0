import { randomBytes } from "node:crypto";
import { sha256 } from "@/server/core/canonical";
import { getDb, type Db, type Tx } from "@/server/db/client";
import { ApiError } from "./http";

export const SCOPES = ["checks:write", "records:read", "agents:write"] as const;
export type Scope = (typeof SCOPES)[number];
export type Mode = "live" | "test";
export type Caller = { keyId: string; workspaceId: string; mode: Mode; scopes: string[] };

const KEY_SHAPE = /^wk_(live|test)_[A-Za-z0-9]{32}$/;
const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";

/** A new key. The full key exists only in this return value; the database keeps its hash. */
export function mintKey(mode: Mode) {
  // Rejection sampling, so every character is equally likely.
  let body = "";
  while (body.length < 32) for (const b of randomBytes(48)) if (b < 248 && body.length < 32) body += ALPHABET[b % 62];
  const key = `wk_${mode}_${body}`;
  return { key, hash: sha256(key), hint: `wk_${mode}_…${body.slice(-4)}` };
}

/** Per one second, per key. The docs state these same numbers (tests/docs-contract.test.ts). */
export const RATE_LIMITS = { checks: 100, other: 25 } as const;

/**
 * Who is calling, or a 401. The key's shape is checked before the database is touched. The lookup is by SHA-256: a key
 * has 190 bits of randomness, so a slow password hash would add cost and no safety, and comparing hashes means a
 * timing difference can reveal nothing about the key.
 */
export async function authenticate(req: Request, scope: Scope, bucket: keyof typeof RATE_LIMITS): Promise<{ db: Db; caller: Caller }> {
  const header = req.headers.get("authorization") ?? "";
  const key = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!KEY_SHAPE.test(key)) throw new ApiError("unauthorized", "The API key is missing or malformed. Send it as `Authorization: Bearer wk_...`.");
  const db = await getDb();
  const { rows } = await db.query<{ key_id: string; workspace_id: string; mode: Mode; scopes: string[] }>("SELECT * FROM warg_authenticate($1)", [sha256(key)]);
  const row = rows[0];
  if (!row) throw new ApiError("unauthorized", "The API key is wrong or has been revoked.");
  if (!row.scopes.includes(scope)) throw new ApiError("forbidden", `This key does not have the \`${scope}\` scope.`);

  const hits = await db.query<{ hits: number }>("SELECT warg_rate_hit($1, $2) AS hits", [row.key_id, bucket]);
  if (Number(hits.rows[0]!.hits) > RATE_LIMITS[bucket]) throw new ApiError("rate_limited", "Too many requests. Wait for the time in `Retry-After`.", undefined, { "Retry-After": "1" });

  return { db, caller: { keyId: row.key_id, workspaceId: row.workspace_id, mode: row.mode, scopes: row.scopes } };
}

/**
 * Runs `fn` as the restricted app role, seeing only this workspace and mode. Every request's data goes through here,
 * so the database itself refuses anything else, even if a query above forgets a filter.
 */
export function asCaller<T>(db: Db, caller: Pick<Caller, "workspaceId" | "mode">, fn: (tx: Tx) => Promise<T>) {
  return db.transaction(async (tx) => {
    await tx.query("SET LOCAL ROLE warg_app");
    await tx.query("SELECT set_config('warg.workspace_id', $1, true), set_config('warg.mode', $2, true)", [caller.workspaceId, caller.mode]);
    return fn(tx);
  });
}
