import { canonical, sha256 } from "./canonical";

/**
 * The record: a chain of events, one chain per workspace and mode. Each event's hash covers its own content and the
 * hash before it, so changing or removing any event breaks every hash after it.
 */
export type RecordContent = {
  workspace_id: string;
  mode: "live" | "test";
  seq: number;
  id: string;
  type: string;
  subject: string;
  occurred_at: string;
  payload: unknown;
};
export type RecordEvent = RecordContent & { prev_hash: string; hash: string };

/** What the first event in a chain points back to. */
export const GENESIS = "0".repeat(64);

export const hashEvent = (prevHash: string, content: RecordContent) => sha256(`${prevHash}\n${canonical(content)}`);

export type Verification = { valid: true; events: number; head_hash: string } | { valid: false; events: number; head_hash: string; first_invalid_seq: number; problem: string };

/** Walks events in order and says where the chain first stops adding up. Feed it from the first event on, or from just after a head already checked. */
export function verifier(after: { seq: number; hash: string } = { seq: 0, hash: GENESIS }) {
  let prev = after.hash;
  let expected = after.seq + 1;
  let events = 0;
  let broken: { seq: number; problem: string } | undefined;
  return {
    add(e: RecordEvent) {
      if (broken) return;
      const { prev_hash, hash, ...content } = e;
      if (e.seq !== expected) broken = { seq: expected, problem: "An event is missing." };
      else if (prev_hash !== prev) broken = { seq: e.seq, problem: "It does not point to the event before it." };
      else if (hashEvent(prev_hash, content) !== hash) broken = { seq: e.seq, problem: "Its content does not match its hash." };
      else {
        prev = hash;
        expected++;
        events++;
      }
    },
    result(): Verification {
      return broken ? { valid: false, events, head_hash: prev, first_invalid_seq: broken.seq, problem: broken.problem } : { valid: true, events, head_hash: prev };
    },
  };
}
