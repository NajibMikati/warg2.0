import { asCaller, authenticate, PERSON_SCOPE } from "./auth";
import { endpoint, json } from "./http";
import { formatAction, formatDecision, type ActionRow, type DecisionRow } from "./records";

const MAX_ROWS = 1000;

type EventRow = { id: string; type: string; subject: string; occurred_at: string; payload: Record<string, unknown>; seq: unknown };

/**
 * What the Decisions screen reads: the newest actions, each with the decision that stands and its story from the
 * record. The screen filters and sorts these in the browser, so up to this many stay instant. `truncated` says when
 * there are more, and the screen says so too.
 */
export const getHistory = endpoint(async (req: Request) => {
  const { db, caller } = await authenticate(req, PERSON_SCOPE, "other");
  const body = await asCaller(db, caller, async (tx) => {
    const actions = (await tx.query<ActionRow & { why: string[]; policy_id: string | null; policy_version: number | null }>("SELECT * FROM actions ORDER BY id DESC LIMIT $1", [MAX_ROWS])).rows;
    const ids = actions.map((a) => a.id);
    const decisions = ids.length ? (await tx.query<DecisionRow>("SELECT * FROM decisions WHERE action_id = ANY ($1)", [ids])).rows : [];
    const subjects = [...ids, ...decisions.map((d) => d.id)];
    const events = subjects.length ? (await tx.query<EventRow>("SELECT id, type, subject, occurred_at, payload, seq FROM record_events WHERE workspace_id = $1 AND mode = $2 AND subject = ANY ($3) ORDER BY seq", [caller.workspaceId, caller.mode, subjects])).rows : [];
    const actionOf = new Map(decisions.map((d) => [d.id, d.action_id]));
    const byAction = new Map<string, EventRow[]>();
    for (const e of events) {
      const key = actionOf.get(e.subject) ?? e.subject;
      byAction.set(key, [...(byAction.get(key) ?? []), e]);
    }
    const standing = new Map(decisions.map((d) => [d.id, d]));
    return {
      object: "history",
      rows: actions.map((a) => {
        const d = a.decision_id ? standing.get(a.decision_id) : undefined;
        return {
          action: { ...formatAction(a), why: a.why, policy: a.policy_id, policy_version: a.policy_version },
          decision: d ? formatDecision(d) : null,
          events: (byAction.get(a.id) ?? []).map((e) => ({ id: e.id, type: e.type, at: e.occurred_at, payload: e.payload })),
        };
      }),
      truncated: actions.length === MAX_ROWS,
      livemode: caller.mode === "live",
    };
  });
  return json(body);
});
