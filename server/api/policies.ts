import { z } from "zod";
import { policyProblems } from "@/server/admin";
import { newId } from "@/server/core/ids";
import type { Tx } from "@/server/db/client";
import { asCaller, authenticate, PERSON_SCOPE, type Caller } from "./auth";
import { parse, readJson } from "./checks";
import { ApiError, endpoint, json } from "./http";
import { appendEvent } from "./ledger";

type IdCtx = { params: Promise<{ id: string }> };

const node = z.discriminatedUnion("kind", [
  z.strictObject({ id: z.string().max(64), kind: z.literal("trigger"), text: z.string().max(500) }),
  z.strictObject({ id: z.string().max(64), kind: z.literal("condition"), field: z.string().max(64), operator: z.enum(["gt", "gte", "lt", "lte", "eq", "neq", "contains", "not_contains"]), value: z.string().max(500) }),
  z.strictObject({ id: z.string().max(64), kind: z.literal("outcome"), outcome: z.enum(["approve", "safer", "route", "block", "flag", "block_message"]), target: z.string().max(200).optional() }),
]);
const version = z.strictObject({
  name: z.string().trim().min(1, "A policy needs a name.").max(200),
  nodes: z.array(node).min(1).max(200),
  sentence: z.string().max(5000),
  agent_ids: z.array(z.string().max(64)).max(500),
});
const creating = version.extend({ action_types: z.array(z.string().max(64)).min(1, "Choose at least one action type.").max(50) });
type Version = z.infer<typeof version>;

function refuseProblems(nodes: Version["nodes"]) {
  const problems = policyProblems(nodes);
  if (problems.length) throw new ApiError("invalid_request", problems.join(" "), "nodes");
}

/**
 * Publishes through the database's one door for this, then records it on both of the workspace's chains in the same
 * transaction, since live and test both enforce it. A policy decides what agents may do alone, so the door requires
 * approval authority over every kind of action the policy covers.
 */
async function publish(tx: Tx, caller: Caller, id: string, body: Version, actionTypes: string[] | null) {
  const by = caller.person!.id;
  const { rows } = await tx.query<{ version: number | null }>("SELECT warg_publish_policy($1, $2, $3, $4, $5::jsonb, $6, $7) AS version", [id, body.name, actionTypes, body.agent_ids, JSON.stringify(body.nodes), body.sentence, by]);
  const version = rows[0]!.version === null ? null : Number(rows[0]!.version);
  if (version === null) throw new ApiError("not_found", `No policy ${id} in this workspace.`);
  if (version === -1) throw new ApiError("forbidden", "Publishing this policy needs your approval authority to cover every kind of action in it.");
  const event = { type: "policy.published", subject: id, occurredAt: new Date(), payload: { version, nodes: body.nodes, sentence: body.sentence, published_by: by } };
  await appendEvent(tx, caller, event);
  const other = caller.mode === "live" ? "test" : "live";
  await tx.query("SELECT set_config('warg.mode', $1, true)", [other]);
  await appendEvent(tx, { workspaceId: caller.workspaceId, mode: other }, event);
  await tx.query("SELECT set_config('warg.mode', $1, true)", [caller.mode]);
  return version;
}

/** A new policy, at version 1. */
export const createPolicy = endpoint(async (req: Request) => {
  const { db, caller } = await authenticate(req, PERSON_SCOPE, "other");
  const body = parse(creating, await readJson(req));
  refuseProblems(body.nodes);
  const id = newId("pol");
  const version = await asCaller(db, caller, (tx) => publish(tx, caller, id, body, body.action_types));
  return json({ id, version }, 201);
});

/** The next version of a policy. New checks use it at once. */
export const publishVersion = endpoint(async (req: Request, ctx: IdCtx) => {
  const { db, caller } = await authenticate(req, PERSON_SCOPE, "other");
  const { id } = await ctx.params;
  const body = parse(version, await readJson(req));
  refuseProblems(body.nodes);
  const n = await asCaller(db, caller, (tx) => publish(tx, caller, id, body, null));
  return json({ id, version: n });
});
