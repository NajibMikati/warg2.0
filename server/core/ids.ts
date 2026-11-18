import { randomBytes } from "node:crypto";

const ALPHABET = "0123456789abcdefghjkmnpqrstvwxyz";

function encode(bytes: Uint8Array, length: number) {
  let out = "";
  for (let i = 0; i < length; i++) out += ALPHABET[bytes[i]! % 32];
  return out;
}

/**
 * Ids sort by the time they were made: ten characters of milliseconds, then twelve random ones. Lists can page on the
 * id alone, and two servers can make ids at once without talking to each other.
 */
export function newId(prefix: "act" | "dec" | "evt" | "req" | "key" | "wsp" | "qst" | "ses" | "pol" | "rpl" | "con" | "pev" | "mex" | "usr" | "tsk" | "cas" | "hld" | "run") {
  let time = Date.now();
  let head = "";
  for (let i = 0; i < 10; i++) {
    head = ALPHABET[time % 32]! + head;
    time = Math.floor(time / 32);
  }
  return `${prefix}_${head}${encode(randomBytes(12), 12)}`;
}
