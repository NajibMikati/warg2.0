import { randomBytes } from "node:crypto";
import { asCaller } from "./api/auth";
import type { Db } from "./db/client";

/**
 * Production's two logins (server/README.md): the owner runs migrations, and the API connects as warg_api, which can do
 * nothing except what warg_app can. This creates that login and checks it really is that limited, on the real database.
 */
export const API_LOGIN = "warg_api";

/** So one stuck query or abandoned transaction cannot hold a chain's lock, or a pooled connection, for long. */
export const API_LIMITS = { statement_timeout: "15s", lock_timeout: "10s", idle_in_transaction_session_timeout: "15s" };

export const apiLoginExists = async (db: Db) => (await db.query("SELECT 1 FROM pg_roles WHERE rolname = $1", [API_LOGIN])).rows.length > 0;

/** Goes into SQL and a URL, so only characters needing no escaping in either, and enough of them to be unguessable. */
const SAFE_PASSWORD = /^[A-Za-z0-9_-]{32,}$/;

/** Creates the login with a new password, or gives it a new one. Without one to set, it makes one. Returns the password. */
export async function provisionApiLogin(db: Db, chosen?: string) {
  if (chosen !== undefined && !SAFE_PASSWORD.test(chosen)) throw new Error("The password must be at least 32 characters, using only letters, digits, - and _.");
  const password = chosen ?? randomBytes(32).toString("hex");
  if (await apiLoginExists(db)) await db.query(`ALTER ROLE ${API_LOGIN} LOGIN PASSWORD '${password}'`);
  else await db.query(`CREATE ROLE ${API_LOGIN} LOGIN PASSWORD '${password}' IN ROLE warg_app NOCREATEDB NOCREATEROLE NOBYPASSRLS`);
  for (const [setting, value] of Object.entries(API_LIMITS)) await db.query(`ALTER ROLE ${API_LOGIN} SET ${setting} = '${value}'`);
  return password;
}

/** The API's connection string: the owner's, with the restricted login, through Neon's pooler. */
export function apiLoginUrl(ownerUrl: string, password: string) {
  const url = new URL(ownerUrl);
  url.username = API_LOGIN;
  url.password = password;
  const [endpoint, ...rest] = url.hostname.split(".");
  if (url.hostname.endsWith(".neon.tech") && !endpoint!.endsWith("-pooler")) url.hostname = [`${endpoint}-pooler`, ...rest].join(".");
  return url.toString();
}

export type Finding = { name: string; ok: boolean; detail?: string };

const refused = async (db: Db, sql: string) => {
  try {
    await db.query(sql);
    return false;
  } catch (e) {
    return /permission denied/.test(e instanceof Error ? e.message : "");
  }
};

/** Run while connected as the API's login. It changes nothing. */
export async function checkApiLogin(db: Db): Promise<Finding[]> {
  const out: Finding[] = [];
  const { rows } = await db.query<{ who: string; rolsuper: boolean; rolcreaterole: boolean; rolcreatedb: boolean; rolbypassrls: boolean; rolconfig: string[] | null; can_create: boolean; extra_roles: string[] }>(
    `SELECT current_user AS who, rolsuper, rolcreaterole, rolcreatedb, rolbypassrls, rolconfig,
       has_schema_privilege(current_user, 'public', 'CREATE') AS can_create,
       ARRAY(SELECT o.rolname::text FROM pg_roles o WHERE o.rolname NOT IN (current_user, 'warg_app') AND pg_has_role(current_user, o.oid, 'MEMBER')) AS extra_roles
     FROM pg_roles WHERE rolname = current_user`,
  );
  const me = rows[0]!;
  out.push({ name: `Connected as ${API_LOGIN}`, ok: me.who === API_LOGIN, detail: me.who });
  out.push({ name: "It cannot create roles or databases", ok: !me.rolsuper && !me.rolcreaterole && !me.rolcreatedb });
  out.push({ name: "It cannot bypass row level security", ok: !me.rolbypassrls });
  out.push({ name: "It belongs to no role but warg_app", ok: me.extra_roles.length === 0, detail: me.extra_roles.join(", ") || undefined });
  out.push({ name: "It cannot create tables", ok: !me.can_create });
  out.push({ name: "Its queries and transactions have time limits", ok: Object.entries(API_LIMITS).every(([k, v]) => me.rolconfig?.includes(`${k}=${v}`)) });
  for (const table of ["api_keys", "sessions", "leads"]) out.push({ name: `It cannot read ${table}`, ok: await refused(db, `SELECT 1 FROM ${table} LIMIT 1`) });
  out.push({ name: "It cannot change the record", ok: await refused(db, "UPDATE record_events SET id = id") });
  const seen = await asCaller(db, { workspaceId: "wsp_nobody", mode: "test" }, (tx) => tx.query<{ n: number }>("SELECT count(*)::int AS n FROM agents"));
  out.push({ name: "Row level security hides other workspaces", ok: seen.rows[0]!.n === 0 });
  // Writes to one record take turns on an advisory lock: held across a transaction, even through a pooler.
  const started = Date.now();
  await Promise.all(Array.from({ length: 5 }, () => db.transaction(async (tx) => {
    await tx.query("SELECT pg_advisory_xact_lock(hashtextextended('warg-check', 0))");
    await tx.query("SELECT pg_sleep(0.05)");
  })));
  const held = Date.now() - started;
  out.push({ name: "Transactions take turns on a lock", ok: held >= 245, detail: `${held} ms for 5 of 50 ms` });
  return out;
}
