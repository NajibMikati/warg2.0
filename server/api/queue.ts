import type { Tx } from "@/server/db/client";
import { nextInChain } from "@/server/core/decide";
import { asCaller, authenticate, PERSON_SCOPE, type Caller } from "./auth";
import { loadChain } from "./checks";
import { endpoint, json } from "./http";
import { formatAction, type ActionRow } from "./records";

const MAX_QUEUE = 200;

async function people(tx: Tx, caller: Caller) {
  const { rows } = await tx.query<{ id: string; name: string; email: string; title: string; team: string; delegate_to: string | null; delegate_until: unknown }>("SELECT id, name, email, title, team, delegate_to, delegate_until FROM people WHERE workspace_id = $1 ORDER BY name", [caller.workspaceId]);
  return rows;
}

/**
 * Everything the Approvals screen needs, in one consistent read: who you are, who everyone is, and what is waiting with
 * its case. It is one call so the queue, the names and the counts always come from the same moment.
 */
export const getQueue = endpoint(async (req: Request) => {
  const { db, caller } = await authenticate(req, PERSON_SCOPE, "other");
  const body = await asCaller(db, caller, async (tx) => {
    const everyone = await people(tx, caller);
    const me = everyone.find((p) => p.id === caller.person!.id)!;
    const agents = (await tx.query<{ id: string; name: string; vendor: string; model: string | null; owner_id: string | null; status: string; watch_only: boolean; limits: Record<string, number>; created_at: string }>("SELECT id, name, vendor, model, owner_id, status, watch_only, limits, created_at FROM agents WHERE workspace_id = $1 ORDER BY id", [caller.workspaceId])).rows;
    const policies = (await tx.query<{ id: string; name: string; type: string; action_types: string[]; agent_ids: string[] }>("SELECT id, name, type, action_types, agent_ids FROM policies WHERE workspace_id = $1 ORDER BY id", [caller.workspaceId])).rows;
    const versions = (await tx.query<{ policy_id: string; version: number; nodes: unknown; sentence: string; published_by: string; published_at: string }>("SELECT policy_id, version, nodes, sentence, published_by, published_at FROM policy_versions WHERE workspace_id = $1 ORDER BY version DESC", [caller.workspaceId])).rows;
    const authority = (await tx.query<{ action_type: string; max_amount: unknown }>("SELECT action_type, max_amount FROM authority WHERE workspace_id = $1 AND person_id = $2", [caller.workspaceId, caller.person!.id])).rows;
    const waiting = (await tx.query<ActionRow & { why: string[]; policy_id: string | null; policy_version: number | null; escalated: boolean }>("SELECT * FROM actions WHERE status = 'waiting' ORDER BY timeout_at, id LIMIT $1", [MAX_QUEUE])).rows;
    const ids = waiting.map((a) => a.id);
    const questions = ids.length ? (await tx.query<{ action_id: string; question: string; asked_by: string; asked_at: unknown; answer: string | null }>("SELECT action_id, question, asked_by, asked_at, answer FROM questions WHERE action_id = ANY ($1) ORDER BY id", [ids])).rows : [];
    const chain = await loadChain(tx, caller);
    const track = (
      await tx.query<{ agent_id: string; type: string; proposed: number; unchanged: number; changed: number; rejected: number }>(
        `SELECT a.agent_id, a.type, count(*)::int AS proposed,
           count(*) FILTER (WHERE d.outcome = 'approve')::int AS unchanged,
           count(*) FILTER (WHERE d.outcome = 'change')::int AS changed,
           count(*) FILTER (WHERE d.outcome = 'reject')::int AS rejected
         FROM actions a LEFT JOIN decisions d ON d.workspace_id = a.workspace_id AND d.id = a.decision_id
         WHERE a.created_at > now() - interval '30 days'
         GROUP BY a.agent_id, a.type`,
      )
    ).rows;
    return {
      object: "queue",
      workspace: { name: caller.workspaceName },
      me: { id: me.id, name: me.name, email: me.email, title: me.title, team: me.team, authority: Object.fromEntries(authority.map((a) => [a.action_type, a.max_amount === null ? null : Number(a.max_amount)])), delegation: me.delegate_to ? { to: me.delegate_to, until: new Date(me.delegate_until as string).toISOString() } : null },
      people: everyone.map((p) => ({ id: p.id, name: p.name, email: p.email, title: p.title, team: p.team })),
      agents: agents.map((a) => ({ id: a.id, name: a.name, vendor: a.vendor, model: a.model, owner: a.owner_id, status: a.status, watch_only: a.watch_only, limits: a.limits, connected_at: a.created_at })),
      // Newest version first. A policy's steps are its newest version's.
      policies: policies.map((p) => {
        const mine = versions.filter((v) => v.policy_id === p.id);
        return { id: p.id, name: p.name, type: p.type, action_types: p.action_types, agent_ids: p.agent_ids, version: mine[0]?.version ?? 0, nodes: mine[0]?.nodes ?? [], sentence: mine[0]?.sentence ?? "", versions: mine.map((v) => ({ version: v.version, published_by: v.published_by, published_at: v.published_at, sentence: v.sentence })) };
      }),
      actions: waiting.map((a) => ({
        ...formatAction(a),
        why: a.why,
        policy: a.policy_id,
        policy_version: a.policy_version,
        questions: questions.filter((q) => q.action_id === a.id).map((q) => ({ question: q.question, asked_by: q.asked_by, asked_at: new Date(q.asked_at as string).toISOString(), answer: q.answer })),
        // Who it goes to if nobody decides in time. Null means it is rejected instead.
        next: a.escalated ? null : (nextInChain(chain, a.type, a.amount === null ? null : Number(a.amount), a.assigned_to) ?? null),
      })),
      track: Object.fromEntries(track.map((t) => [`${t.agent_id}|${t.type}`, { proposed: t.proposed, unchanged: t.unchanged, changed: t.changed, rejected: t.rejected }])),
      truncated: waiting.length === MAX_QUEUE,
      livemode: caller.mode === "live",
    };
  });
  return json(body);
});
