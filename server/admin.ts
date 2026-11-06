import { newId } from "@/server/core/ids";
import { conditionFields } from "@/lib/policy-language";
import { actionTypes } from "@/lib/mock/registry";
import { rulesOf } from "@/lib/policy-eval";
import type { PolicyNode } from "@/lib/types";
import { asCaller, DEFAULT_SCOPES, mintKey, mintSession, SCOPES, type Mode, type Role } from "@/server/api/auth";
import { appendEvent } from "@/server/api/ledger";
import type { Db } from "@/server/db/client";

/**
 * What the dashboard and sign-up will do in stage 2: create workspaces, keys, people, agents and policies. For now
 * the command line (scripts/warg.ts) and the tests call these. They run as the database owner, outside any one
 * workspace's view, so nothing here is reachable from the API.
 */

export async function createWorkspace(db: Db, name: string, id: string = newId("wsp")) {
  await db.query("INSERT INTO workspaces (id, name) VALUES ($1, $2)", [id, name]);
  return id;
}

/** Returns the key once. Only its hash is kept, so it can never be shown again. */
export async function createApiKey(db: Db, workspaceId: string, mode: Mode, name: string, scopes: readonly (typeof SCOPES)[number][] = DEFAULT_SCOPES) {
  const { key, hash, hint } = mintKey(mode);
  const id = newId("key");
  await db.query("INSERT INTO api_keys (id, workspace_id, mode, name, hint, hash, scopes) VALUES ($1, $2, $3, $4, $5, $6, $7)", [id, workspaceId, mode, name, hint, hash, [...scopes]]);
  return { id, key, hint };
}

/** Signs a person in. WorkOS will call this after checking who they are; until then the command line does. */
export async function createSession(db: Db, workspaceId: string, personId: string, mode: Mode = "live", hours = 12) {
  const { token, hash } = mintSession();
  const id = newId("ses");
  await db.query("INSERT INTO sessions (id, hash, workspace_id, person_id, mode, expires_at) VALUES ($1, $2, $3, $4, $5, now() + make_interval(hours => $6))", [id, hash, workspaceId, personId, mode, hours]);
  return { id, token };
}

/** A person's role in their workspace. Run as the owner: the request's role cannot change anyone's, its own included. */
export const setRole = (db: Db, workspaceId: string, personId: string, role: Role) => db.query("UPDATE people SET role = $3 WHERE workspace_id = $1 AND id = $2", [workspaceId, personId, role]);

export const endSession = (db: Db, id: string) => db.query("UPDATE sessions SET revoked_at = now() WHERE id = $1", [id]);

export const setApprovalTimeout = (db: Db, workspaceId: string, minutes: number) =>
  db.query("INSERT INTO workspace_settings (workspace_id, approval_timeout_minutes) VALUES ($1, $2) ON CONFLICT (workspace_id) DO UPDATE SET approval_timeout_minutes = EXCLUDED.approval_timeout_minutes", [workspaceId, minutes]);

export const revokeApiKey = (db: Db, id: string) => db.query("UPDATE api_keys SET revoked_at = now() WHERE id = $1 AND revoked_at IS NULL", [id]);

export type NewPerson = { id: string; name: string; email: string; title?: string; team?: string; groups?: string[]; chainPosition?: number; authority?: Record<string, number | null>; role?: Role };

export async function addPerson(db: Db, workspaceId: string, p: NewPerson) {
  await db.query("INSERT INTO people (workspace_id, id, name, email, groups, chain_position, title, team, role) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)", [workspaceId, p.id, p.name, p.email, p.groups ?? [], p.chainPosition ?? null, p.title ?? "", p.team ?? "", p.role ?? "member"]);
  for (const [type, max] of Object.entries(p.authority ?? {})) await db.query("INSERT INTO authority (workspace_id, person_id, action_type, max_amount) VALUES ($1, $2, $3, $4)", [workspaceId, p.id, type, max]);
}

export type NewAgent = { id: string; name: string; vendor: string; model?: string; ownerId?: string; limits?: Record<string, number>; watchOnly?: boolean; status?: "active" | "paused" };

export const addAgent = (db: Db, workspaceId: string, a: NewAgent) =>
  db.query("INSERT INTO agents (workspace_id, id, name, vendor, model, owner_id, limits, watch_only, status) VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8, $9)", [workspaceId, a.id, a.name, a.vendor, a.model ?? null, a.ownerId ?? null, JSON.stringify(a.limits ?? {}), a.watchOnly ?? false, a.status ?? "active"]);

export type FirstWorkspace = { name: string; ownerName: string; ownerEmail: string; keys: { mode: Mode; hash: string; hint: string }[] };

/** A key minted elsewhere, from its hash alone, as with the first workspace's. For a workspace that already exists. */
export async function registerApiKey(db: Db, workspaceId: string, mode: Mode, name: string, hash: string, hint: string, scopes: readonly (typeof SCOPES)[number][]) {
  if (!/^[0-9a-f]{64}$/.test(hash)) throw new Error("A key hash is 64 hex characters. Send the hash, never the key.");
  if (!new RegExp(`^wk_${mode}_…[A-Za-z0-9]{4}$`).test(hint)) throw new Error(`The hint for a ${mode} key looks like wk_${mode}_…abcd.`);
  const id = newId("key");
  await db.query("INSERT INTO api_keys (id, workspace_id, mode, name, hint, hash, scopes) VALUES ($1, $2, $3, $4, $5, $6, $7)", [id, workspaceId, mode, name, hint, hash, [...scopes]]);
  return id;
}

/**
 * Production's first workspace: one person who can approve anything, and keys minted elsewhere. Only each key's hash ever
 * arrives here, so the key itself never reaches a log or this database. It refuses to run twice, and saves all or nothing.
 */
export async function createFirstWorkspace(db: Db, w: FirstWorkspace) {
  if (!w.name.trim() || !w.ownerName.trim()) throw new Error("A workspace and its owner each need a name.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(w.ownerEmail)) throw new Error("The owner needs a valid email.");
  if (!w.keys.length) throw new Error("A workspace needs at least one key.");
  for (const k of w.keys) {
    if (!/^[0-9a-f]{64}$/.test(k.hash)) throw new Error("A key hash is 64 hex characters. Send the hash, never the key.");
    if (!new RegExp(`^wk_${k.mode}_…[A-Za-z0-9]{4}$`).test(k.hint)) throw new Error(`The hint for a ${k.mode} key looks like wk_${k.mode}_…abcd.`);
  }
  const { rows } = await db.query<{ n: number }>("SELECT count(*)::int AS n FROM workspaces");
  if (Number(rows[0]!.n) > 0) throw new Error("This database already has a workspace. Nothing was changed.");
  const id = newId("wsp");
  return db.transaction(async (tx) => {
    await tx.query("INSERT INTO workspaces (id, name) VALUES ($1, $2)", [id, w.name.trim()]);
    await tx.query("INSERT INTO people (workspace_id, id, name, email, groups, chain_position, title, team, role) VALUES ($1, 'usr_owner', $2, $3, '{}', 1, 'Owner', '', 'owner')", [id, w.ownerName.trim(), w.ownerEmail]);
    for (const t of actionTypes) await tx.query("INSERT INTO authority (workspace_id, person_id, action_type, max_amount) VALUES ($1, 'usr_owner', $2, NULL)", [id, t.id]);
    for (const k of w.keys) await tx.query("INSERT INTO api_keys (id, workspace_id, mode, name, hint, hash, scopes) VALUES ($1, $2, $3, $4, $5, $6, $7)", [newId("key"), id, k.mode, `First ${k.mode} key`, k.hint, k.hash, [...DEFAULT_SCOPES]]);
    return id;
  });
}

/** A policy that could never be evaluated safely is refused here, not discovered when real money is on the line. */
export function policyProblems(nodes: PolicyNode[]) {
  const problems: string[] = [];
  if (!rulesOf(nodes).length) problems.push("A policy needs at least one step with an outcome.");
  for (const n of nodes) {
    if (n.kind !== "condition") continue;
    if (!conditionFields[n.field]) problems.push(`Unknown field: ${n.field}.`);
    else if (!["text", "yesno"].includes(conditionFields[n.field]!.kind) && !Number.isFinite(Number(n.value))) problems.push(`${n.field} needs a number, not "${n.value}".`);
  }
  return problems;
}

export type NewPolicy = { id: string; name: string; actionTypes: string[]; agentIds?: string[]; nodes: PolicyNode[]; sentence: string; publishedBy: string };

/** Creates a policy or publishes its next version, on the record of both modes, since both enforce it. */
export async function publishPolicy(db: Db, workspaceId: string, p: NewPolicy) {
  const problems = policyProblems(p.nodes);
  if (problems.length) throw new Error(`${p.id}: ${problems.join(" ")}`);
  await db.query("INSERT INTO policies (workspace_id, id, name, type, action_types, agent_ids) VALUES ($1, $2, $3, 'action', $4, $5) ON CONFLICT (workspace_id, id) DO UPDATE SET name = EXCLUDED.name, action_types = EXCLUDED.action_types, agent_ids = EXCLUDED.agent_ids", [workspaceId, p.id, p.name, p.actionTypes, p.agentIds ?? []]);
  const { rows } = await db.query<{ next: number }>("SELECT coalesce(max(version), 0) + 1 AS next FROM policy_versions WHERE workspace_id = $1 AND policy_id = $2", [workspaceId, p.id]);
  const version = Number(rows[0]!.next);
  await db.query("INSERT INTO policy_versions (workspace_id, policy_id, version, nodes, sentence, published_by) VALUES ($1, $2, $3, $4::jsonb, $5, $6)", [workspaceId, p.id, version, JSON.stringify(p.nodes), p.sentence, p.publishedBy]);
  for (const mode of ["live", "test"] as const) await asCaller(db, { workspaceId, mode }, (tx) => appendEvent(tx, { workspaceId, mode }, { type: "policy.published", subject: p.id, occurredAt: new Date(), payload: { version, nodes: p.nodes, sentence: p.sentence, published_by: p.publishedBy } }));
  return version;
}
