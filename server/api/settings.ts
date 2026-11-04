import { z } from "zod";
import type { Tx } from "@/server/db/client";
import { asCaller, authenticate, PERSON_SCOPE, type Caller } from "./auth";
import { parse, readJson } from "./checks";
import { ApiError, endpoint, json } from "./http";
import { appendEvent } from "./ledger";

type IdCtx = { params: Promise<{ id: string }> };

/** The changes people make to Warg itself, as opposed to what agents did. */
const ACTIVITY = ["agent.updated", "policy.published", "authority.changed", "workspace.updated", "delegation.set", "delegation.ended", "key.rotated", "key.revoked"];
const MAX_ACTIVITY = 500;

/** Settings changes both modes enforce, so they go on both chains, in one transaction. */
async function onBothChains(tx: Tx, caller: Caller, event: { type: string; subject: string; occurredAt: Date; payload: unknown }) {
  await appendEvent(tx, caller, event);
  const other = caller.mode === "live" ? "test" : "live";
  await tx.query("SELECT set_config('warg.mode', $1, true)", [other]);
  await appendEvent(tx, { workspaceId: caller.workspaceId, mode: other }, event);
  await tx.query("SELECT set_config('warg.mode', $1, true)", [caller.mode]);
}

const authorityRows = async (tx: Tx) => (await tx.query<{ person_id: string; action_type: string; max_amount: string | number | null }>("SELECT person_id, action_type, max_amount FROM authority ORDER BY person_id, action_type")).rows;

/** What the Settings screens read, in one consistent moment. */
export const getSettings = endpoint(async (req: Request) => {
  const { db, caller } = await authenticate(req, PERSON_SCOPE, "other");
  const body = await asCaller(db, caller, async (tx) => {
    const timeout = (await tx.query<{ approval_timeout_minutes: number }>("SELECT approval_timeout_minutes FROM workspace_settings")).rows[0];
    const events = (await tx.query<{ id: string; type: string; subject: string; occurred_at: string; payload: Record<string, unknown> }>("SELECT id, type, subject, occurred_at, payload FROM record_events WHERE type = ANY ($1) ORDER BY seq DESC LIMIT $2", [ACTIVITY, MAX_ACTIVITY])).rows;
    return { approval_timeout_minutes: timeout?.approval_timeout_minutes ?? 240, authority: (await authorityRows(tx)).map((a) => ({ person: a.person_id, action_type: a.action_type, max_amount: a.max_amount === null ? null : Number(a.max_amount) })), activity: events };
  });
  return json(body);
});

const authorityBody = z.strictObject({
  types: z.array(z.string().max(64)).max(50),
  max_amount: z.number().int("Authority must be a whole number of cents.").min(0, "Authority cannot be negative.").max(Number.MAX_SAFE_INTEGER).nullable(),
});

/** Replaces what one person may approve. The database applies the rule: not yourself, and no further than you could approve. */
export const setAuthority = endpoint(async (req: Request, ctx: IdCtx) => {
  const { db, caller } = await authenticate(req, PERSON_SCOPE, "other");
  const { id } = await ctx.params;
  const body = parse(authorityBody, await readJson(req));
  await asCaller(db, caller, async (tx) => {
    const before = (await authorityRows(tx)).filter((a) => a.person_id === id).map((a) => ({ action_type: a.action_type, max_amount: a.max_amount === null ? null : Number(a.max_amount) }));
    const answer = (await tx.query<{ answer: number | null }>("SELECT warg_set_authority($1, $2, $3, $4) AS answer", [id, body.types, body.max_amount, caller.person!.id])).rows[0]!.answer;
    if (answer === null) throw new ApiError("not_found", `No person ${id} in this workspace.`);
    if (Number(answer) === -1) throw new ApiError("forbidden", "You cannot change your own approval authority. Someone else has to.");
    if (Number(answer) === -2) throw new ApiError("forbidden", "You can only give or take away authority you could approve yourself.");
    await onBothChains(tx, caller, { type: "authority.changed", subject: id, occurredAt: new Date(), payload: { changed_by: caller.person!.id, before, after: { types: body.types, max_amount: body.max_amount } } });
  });
  return json({ person: id, ...body });
});

const workspaceBody = z.strictObject({ approval_timeout_minutes: z.number().int().min(60, "A timeout is at least an hour.").max(1440, "A timeout is at most a day.") });

export const updateWorkspace = endpoint(async (req: Request) => {
  const { db, caller } = await authenticate(req, PERSON_SCOPE, "other");
  const body = parse(workspaceBody, await readJson(req));
  await asCaller(db, caller, async (tx) => {
    const before = (await tx.query<{ approval_timeout_minutes: number }>("SELECT approval_timeout_minutes FROM workspace_settings")).rows[0]?.approval_timeout_minutes ?? 240;
    const answer = (await tx.query<{ answer: number }>("SELECT warg_set_timeout($1, $2) AS answer", [body.approval_timeout_minutes, caller.person!.id])).rows[0]!.answer;
    if (Number(answer) === -1) throw new ApiError("forbidden", "Changing the timeout needs someone with no limit on at least one kind of action.");
    await onBothChains(tx, caller, { type: "workspace.updated", subject: caller.workspaceId, occurredAt: new Date(), payload: { changed_by: caller.person!.id, before: { approval_timeout_minutes: before }, after: body } });
  });
  return json(body);
});
