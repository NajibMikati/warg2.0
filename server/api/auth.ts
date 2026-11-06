import { randomBytes } from "node:crypto";
import { sha256 } from "@/server/core/canonical";
import { getDb, type Db, type Tx } from "@/server/db/client";
import { ApiError, fromOurPages } from "./http";

export const SCOPES = ["checks:write", "records:read", "agents:write", "keys:write"] as const;
/** What a new key holds unless it asks for something else. Managing keys is never implied: an agent's key must not hold it. */
export const DEFAULT_SCOPES = ["checks:write", "records:read", "agents:write"] as const;
/** What an agent's own key should hold: it cannot raise its own limit. */
export const AGENT_SCOPES = ["checks:write", "records:read"] as const;
/** Only for signed-in people. A key can never hold it: an agent must not be able to approve its own actions. */
export const PERSON_SCOPE = "people:decide";
export type Scope = (typeof SCOPES)[number] | typeof PERSON_SCOPE;
export type Mode = "live" | "test";
export type Role = "owner" | "admin" | "member";
/**
 * Who is calling. `keyHash` is the hash of the key or session token the request was made with: the doors that manage keys
 * take it, and check for themselves that it may.
 */
export type Caller = { keyId: string; workspaceId: string; mode: Mode; scopes: string[]; person?: { id: string; name: string; role: Role }; workspaceName?: string; keyHash?: string };

/** An owner or admin may manage the workspace's keys from the dashboard. A member decides within their authority only. */
const MANAGES_KEYS: readonly Role[] = ["owner", "admin"];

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

const SESSION_SHAPE = /^ws_[A-Za-z0-9]{32}$/;
/**
 * The sign-in cookie. Deployed, it carries the `__Host-` prefix, so the browser only accepts it from this exact host, over
 * HTTPS, for the whole site: a subdomain cannot set or shadow it. A laptop on plain HTTP cannot use the prefix.
 */
export const SESSION_COOKIE = process.env.NODE_ENV === "production" ? "__Host-warg_session" : "warg_session";

/** A new sign-in token. Like a key, it exists only in this return value and the database keeps its hash. */
export function mintSession() {
  let body = "";
  while (body.length < 32) for (const b of randomBytes(48)) if (b < 248 && body.length < 32) body += ALPHABET[b % 62];
  const token = `ws_${body}`;
  return { token, hash: sha256(token) };
}

function cookieToken(req: Request) {
  for (const part of (req.headers.get("cookie") ?? "").split(";")) {
    const [k, v] = part.trim().split("=");
    if (k === SESSION_COOKIE && v) return v;
  }
  return undefined;
}

/** A browser's cookie goes along on requests other sites trigger, so a change must come from our own pages. */
function refuseCrossSite(req: Request) {
  if (req.method === "GET" || req.method === "HEAD") return;
  if (!fromOurPages(req)) throw new ApiError("forbidden", "This request did not come from Warg's own pages.");
}

/** Per one second, per key. The docs state these same numbers (tests/docs-contract.test.ts). */
export const RATE_LIMITS = { checks: 100, other: 25 } as const;

/**
 * Who is calling, or a 401. The key's shape is checked before the database is touched. The lookup is by SHA-256: a key
 * has 190 bits of randomness, so a slow password hash would add cost and no safety, and comparing hashes means a
 * timing difference can reveal nothing about the key.
 */
export async function authenticate(req: Request, scope: Scope | readonly Scope[], bucket: keyof typeof RATE_LIMITS): Promise<{ db: Db; caller: Caller }> {
  const header = req.headers.get("authorization") ?? "";
  const bearer = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  const cookie = bearer ? undefined : cookieToken(req);
  const sessionToken = SESSION_SHAPE.test(bearer) ? bearer : cookie;
  const needed = typeof scope === "string" ? [scope] : scope;

  let caller: Caller;
  const db = await (async () => {
    if (!sessionToken && !KEY_SHAPE.test(bearer)) throw new ApiError("unauthorized", "The API key is missing or malformed. Send it as `Authorization: Bearer wk_...`.");
    return getDb();
  })();
  if (sessionToken) {
    if (!SESSION_SHAPE.test(sessionToken)) throw new ApiError("unauthorized", "This session is not valid. Sign in again.");
    if (cookie) refuseCrossSite(req);
    const hash = sha256(sessionToken);
    const { rows } = await db.query<{ session_id: string; workspace_id: string; workspace_name: string; person_id: string; person_name: string; mode: Mode; role: Role }>("SELECT * FROM warg_session($1)", [hash]);
    const row = rows[0];
    if (!row) throw new ApiError("unauthorized", "This session has ended. Sign in again.");
    const scopes = ["records:read", PERSON_SCOPE, ...(MANAGES_KEYS.includes(row.role) ? ["keys:write"] : [])];
    caller = { keyId: row.session_id, workspaceId: row.workspace_id, mode: row.mode, scopes, person: { id: row.person_id, name: row.person_name, role: row.role }, workspaceName: row.workspace_name, keyHash: hash };
  } else {
    const { rows } = await db.query<{ key_id: string; workspace_id: string; mode: Mode; scopes: string[] }>("SELECT * FROM warg_authenticate($1)", [sha256(bearer)]);
    const row = rows[0];
    if (!row) throw new ApiError("unauthorized", "The API key is wrong or has been revoked.");
    caller = { keyId: row.key_id, workspaceId: row.workspace_id, mode: row.mode, scopes: row.scopes, keyHash: sha256(bearer) };
  }
  if (!needed.some((s) => caller.scopes.includes(s))) {
    const msg = needed.includes(PERSON_SCOPE) ? "Only a signed-in person can do this. An API key cannot." : caller.person ? "Only an owner or admin of this workspace can do this." : `This key does not have the \`${needed[0]}\` scope.`;
    throw new ApiError("forbidden", msg);
  }

  const hits = await db.query<{ hits: number }>("SELECT warg_rate_hit($1, $2) AS hits", [caller.keyId, bucket]);
  if (Number(hits.rows[0]!.hits) > RATE_LIMITS[bucket]) throw new ApiError("rate_limited", "Too many requests. Wait for the time in `Retry-After`.", undefined, { "Retry-After": "1" });

  return { db, caller };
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
