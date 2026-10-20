/** Shared timing constants, measured from cursor.com (03-MOTION.md). Safe to import on the server. */

export const TYPE_MS_PER_CHAR = 44;
export const TYPE_LEAD_MS = 350;
export const TYPE_TAIL_MS = 250;
export const STEP_CADENCE_MS = 700;
export const PARALLEL_STAGGER_MS = 200;
export const CYCLE_MS = 2000;
export const HOLD_MS = 2500;

/**
 * One moment in a mockup's script. `input` marks a moment a person causes (a click): when the visitor has taken
 * over a mockup, the script waits at each input until the visitor does it themselves.
 */
export type Cue = { readonly id: string; readonly at: number; readonly input?: boolean };

/** Shift a list of cues by an offset (used to chain hero scenarios). */
export function offset<const C extends readonly Cue[]>(by: number, cues: C): C {
  return cues.map((c) => ({ ...c, at: c.at + by })) as unknown as C;
}

/** How long a typing cue takes, so scripts can place the next cue exactly. */
export function typingDuration(text: string): number {
  return TYPE_LEAD_MS + text.length * TYPE_MS_PER_CHAR + TYPE_TAIL_MS;
}
