import { describe, expect, it } from "vitest";
import { canonical } from "@/server/core/canonical";
import { GENESIS, hashEvent, verifier, type RecordEvent } from "@/server/core/record";

function chain(n: number) {
  const out: RecordEvent[] = [];
  let prev = GENESIS;
  for (let seq = 1; seq <= n; seq++) {
    const content = { workspace_id: "w", mode: "live" as const, seq, id: `evt_${seq}`, type: "t", subject: "s", occurred_at: "2026-01-01T00:00:00.000Z", payload: { amount: seq * 100, nested: { b: 1, a: [1, "x", null] } } };
    const hash = hashEvent(prev, content);
    out.push({ ...content, prev_hash: prev, hash });
    prev = hash;
  }
  return out;
}
const verify = (events: RecordEvent[]) => {
  const v = verifier();
  events.forEach((e) => v.add(e));
  return v.result();
};

describe("canonical form", () => {
  it("ignores key order at every level", () => expect(canonical({ b: 1, a: { d: 2, c: [3, { f: 1, e: 2 }] } })).toBe(canonical({ a: { c: [3, { e: 2, f: 1 }], d: 2 }, b: 1 })));
  it("drops undefined, as JSON does", () => expect(canonical({ a: 1, b: undefined })).toBe('{"a":1}'));
  it("refuses what cannot be stored faithfully", () => {
    expect(() => canonical(Number.NaN)).toThrow();
    expect(() => canonical(Number.POSITIVE_INFINITY)).toThrow();
    expect(() => canonical({ a: () => 1 })).toThrow();
  });
  it("cannot be confused by a string that looks like structure", () => expect(canonical({ a: '1,"b":2' })).not.toBe(canonical({ a: 1, b: 2 })));
});

describe("the chain", () => {
  it("verifies when untouched", () => expect(verify(chain(5))).toMatchObject({ valid: true, events: 5 }));
  it("verifies an empty record", () => expect(verify([])).toEqual({ valid: true, events: 0, head_hash: GENESIS }));
  it("catches a changed amount", () => {
    const c = chain(5);
    c[2]!.payload = { amount: 1, nested: { b: 1, a: [1, "x", null] } };
    expect(verify(c)).toMatchObject({ valid: false, first_invalid_seq: 3 });
  });
  it("catches a changed amount with its hash recomputed, at the next event", () => {
    const c = chain(5);
    const { prev_hash, hash: _hash, ...content } = c[2]!;
    const forged = { ...content, payload: { amount: 1 } };
    c[2] = { ...forged, prev_hash, hash: hashEvent(prev_hash, forged) };
    expect(verify(c)).toMatchObject({ valid: false, first_invalid_seq: 4 });
  });
  it("catches a removed event", () => {
    const c = chain(5);
    c.splice(1, 1);
    expect(verify(c)).toMatchObject({ valid: false, first_invalid_seq: 2 });
  });
  it("catches swapped events", () => {
    const c = chain(5);
    [c[1], c[2]] = [c[2]!, c[1]!];
    expect(verify(c)).toMatchObject({ valid: false, first_invalid_seq: 2 });
  });
  it("gives a different hash if any field of the event changes", () => {
    const c = chain(1)[0]!;
    const { prev_hash, hash, ...content } = c;
    for (const change of [{ id: "x" }, { type: "x" }, { subject: "x" }, { occurred_at: "x" }, { mode: "test" as const }, { workspace_id: "x" }, { seq: 2 }]) expect(hashEvent(prev_hash, { ...content, ...change })).not.toBe(hash);
  });
});
