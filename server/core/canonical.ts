import { createHash } from "node:crypto";

/**
 * The one way to turn a value into bytes for hashing: keys sorted at every level and no extra space, so the same
 * content always gives the same hash, whatever order its keys were written or stored in. Postgres does not keep key
 * order in jsonb, so this is what makes a stored event verifiable later.
 */
export function canonical(value: unknown): string {
  if (value === null || typeof value === "boolean" || typeof value === "string") return JSON.stringify(value);
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new TypeError("A number on the record must be finite.");
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) return `[${value.map((v) => canonical(v === undefined ? null : v)).join(",")}]`;
  if (typeof value === "object") {
    const o = value as Record<string, unknown>;
    const keys = Object.keys(o).filter((k) => o[k] !== undefined).sort();
    return `{${keys.map((k) => `${JSON.stringify(k)}:${canonical(o[k])}`).join(",")}}`;
  }
  throw new TypeError(`A ${typeof value} cannot go on the record.`);
}

export const sha256 = (text: string) => createHash("sha256").update(text).digest("hex");
