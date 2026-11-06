import { createHmac, timingSafeEqual } from "node:crypto";

/** How old a signed event may be, as Stripe's own libraries allow: it stops a captured event being sent again later. */
export const STRIPE_TOLERANCE_SECONDS = 300;

/**
 * Whether `payload` is exactly what Stripe signed with this endpoint's secret. The header holds a timestamp and one or
 * more `v1` signatures (several while a secret is being rolled); any one matching is enough. Compared in constant time.
 */
export function verifyStripeSignature(payload: string, header: string | null, secret: string, nowSeconds = Math.floor(Date.now() / 1000)) {
  if (!header) return false;
  let t: number | undefined;
  const sigs: string[] = [];
  for (const part of header.split(",")) {
    const [k, v] = part.split("=", 2).map((s) => s.trim());
    if (k === "t" && v && /^\d+$/.test(v)) t = Number(v);
    if (k === "v1" && v && /^[0-9a-f]{64}$/.test(v)) sigs.push(v);
  }
  if (t === undefined || !sigs.length || Math.abs(nowSeconds - t) > STRIPE_TOLERANCE_SECONDS) return false;
  const expected = createHmac("sha256", secret).update(`${t}.${payload}`, "utf8").digest();
  return sigs.some((s) => timingSafeEqual(Buffer.from(s, "hex"), expected));
}

/** What Stripe sends, for tests and for anyone checking an integration by hand. */
export function signStripePayload(payload: string, secret: string, t = Math.floor(Date.now() / 1000)) {
  return `t=${t},v1=${createHmac("sha256", secret).update(`${t}.${payload}`, "utf8").digest("hex")}`;
}
