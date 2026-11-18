import type { Step, Verdict } from "./grade";

/**
 * The autonomy ladder: how far a workflow's agent may act without a person. Pure, like the grading engine, so every rule
 * is tested on its own and the screen, the API and the docs cannot disagree about what a level needs.
 *
 *   shadow    Every write is captured and answered as the real system would, and never sent. Where every workflow starts.
 *   approve   Every write waits for a person. Needs nothing: a person sees each action before it happens.
 *   limit     Writes at or under the limit go ahead; the rest wait for a person. Needs the cases under the limit proven.
 *   auto      Every write goes ahead. Needs the whole workflow proven.
 *
 * The one rule above the others: when Warg cannot tell whether an action is under the limit, a person decides.
 */

export const LEVELS = ["shadow", "approve", "limit", "auto"] as const;
export type Level = (typeof LEVELS)[number];

/** A limit on one numeric field the workflow is scored on, in that field's own units (cents, for an amount). */
export type Limit = { field: string; max: number };
export type Ladder = { level: Level; limit?: Limit | null };

/** What the agent is told to do with one write. */
export type Answer = "captured" | "allowed" | "held";

export const LEVEL_NAMES: Record<Level, string> = { shadow: "Shadow", approve: "Approve each", limit: "Under a limit", auto: "On its own" };

type V = Pick<Verdict, "verdict" | "graded" | "lower" | "bar">;

/**
 * Whether the evidence supports a level. `under` is the verdict on the graded cases at or under the limit, and is only
 * read for `limit`. A refusal says what is missing in a sentence that can be shown as it is.
 */
export function earned(level: Level, whole: V, under?: V | null): { ok: true } | { ok: false; reason: string } {
  if (level === "shadow" || level === "approve") return { ok: true };
  if (level === "limit") {
    if (!under || !under.graded) return { ok: false, reason: "No scored case is under that limit yet." };
    return under.verdict === "go" ? { ok: true } : { ok: false, reason: "Proven accuracy on the cases under that limit is below the target." };
  }
  if (!whole.graded) return { ok: false, reason: "No case has been scored yet." };
  return whole.verdict === "go" ? { ok: true } : { ok: false, reason: "Proven accuracy is below the target." };
}

/** How one write is answered at a level. A limit on a field the step does not set as a number holds it for a person. */
export function answer(ladder: Ladder, step: Pick<Step, "fields">): Answer {
  switch (ladder.level) {
    case "shadow":
      return "captured";
    case "approve":
      return "held";
    case "auto":
      return "allowed";
    case "limit": {
      const v = ladder.limit ? step.fields[ladder.limit.field] : undefined;
      return ladder.limit && typeof v === "number" && Number.isFinite(v) && v <= ladder.limit.max ? "allowed" : "held";
    }
  }
}

/**
 * After the evidence changes: the level the workflow should be at. A level the evidence no longer supports drops to
 * `approve`, never to shadow, so actions already flowing keep reaching a person instead of stopping without notice.
 * Returns null when nothing changes.
 */
export function stepDown(ladder: Ladder, whole: V, under?: V | null): Ladder | null {
  if (earned(ladder.level, whole, under).ok) return null;
  return { level: "approve", limit: ladder.limit ?? null };
}

/**
 * Whether a case belongs under a limit, read from what really happened: the outcome's value for the field. A case whose
 * outcome does not set the field as a number is not counted under any limit.
 */
export function underLimit(limit: Limit, outcome: { fields: Record<string, unknown> } | undefined) {
  const v = outcome?.fields[limit.field];
  return typeof v === "number" && Number.isFinite(v) && v <= limit.max;
}
