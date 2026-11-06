import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

/**
 * Secrets Warg keeps for a workspace, such as a payment system's signing secret, are stored sealed with AES-256-GCM under
 * one key from `WARG_SECRETS_KEY` (32 bytes, base64), which lives only in the deployment's environment. The database
 * never holds the key, so a copy of the database alone opens nothing. The seam for envelope encryption through a KMS
 * later: only `seal` and `open` change.
 */
const VERSION = "v1";

export class SecretsNotConfigured extends Error {}

function key() {
  const raw = process.env.WARG_SECRETS_KEY;
  const k = raw ? Buffer.from(raw, "base64") : undefined;
  if (!k || k.length !== 32) throw new SecretsNotConfigured("WARG_SECRETS_KEY must be 32 bytes, base64.");
  return k;
}

/** Bound to `context` (the connection's id), so a sealed secret copied onto another row does not open there. */
export function seal(plain: string, context: string) {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key(), iv);
  c.setAAD(Buffer.from(context));
  const body = Buffer.concat([c.update(plain, "utf8"), c.final()]);
  return [VERSION, iv.toString("base64"), c.getAuthTag().toString("base64"), body.toString("base64")].join(".");
}

export function open(sealed: string, context: string) {
  const [v, iv, tag, body] = sealed.split(".");
  if (v !== VERSION || !iv || !tag || !body) throw new Error("Unknown sealed secret.");
  const d = createDecipheriv("aes-256-gcm", key(), Buffer.from(iv, "base64"));
  d.setAAD(Buffer.from(context));
  d.setAuthTag(Buffer.from(tag, "base64"));
  return Buffer.concat([d.update(Buffer.from(body, "base64")), d.final()]).toString("utf8");
}
