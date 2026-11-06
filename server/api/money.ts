import { z } from "zod";
import { newId } from "@/server/core/ids";
import { reconcile, RECONCILED_TYPES, type AnsweredAction, type MoneyCheck, type Payment, type PaymentStatus } from "@/server/core/reconcile";
import { open, seal, SecretsNotConfigured } from "@/server/core/secret-box";
import { verifyStripeSignature } from "@/server/core/stripe-signature";
import { getDb, type Tx } from "@/server/db/client";
import { asCaller, authenticate, PERSON_SCOPE, type Mode } from "./auth";
import { parse, readJson, storable } from "./checks";
import { ApiError, endpoint, json } from "./http";
import { appendEvent } from "./ledger";

type IdCtx = { params: Promise<{ id: string }> };

/** How far back the checks look. Older payments are settled history; the record keeps them. */
const CHECK_DAYS = 120;
const MAX_ROWS = 5000;
const MAX_DELIVERY = 512 * 1024;
/** The refund events Stripe sends. Everything else is answered 200 and left alone, so Stripe does not retry it. */
const STRIPE_REFUND_EVENTS = ["refund.created", "refund.updated", "refund.failed", "charge.refund.updated"];
const STATUSES: PaymentStatus[] = ["pending", "succeeded", "failed", "canceled", "requires_action"];

const notReady = () => new ApiError("service_unavailable", "Payment connections are not set up on this deployment yet.");

/** Where the payment system sends its events: this deployment's own address, as the request reached it. */
function deliveryUrl(req: Request, id: string) {
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? new URL(req.url).host;
  const proto = req.headers.get("x-forwarded-proto") ?? new URL(req.url).protocol.replace(":", "");
  return `${proto}://${host}/v1/connections/${id}/events`;
}

type ConnectionRow = { id: string; system: string; hint: string; created_by: string; created_at: unknown; last_event_at: unknown };
const iso = (v: unknown) => (v == null ? null : new Date(v as string).toISOString());
const formatConnection = (req: Request, r: ConnectionRow) => ({ id: r.id, object: "connection", system: r.system, hint: r.hint, created_by: r.created_by, created_at: iso(r.created_at), last_event_at: iso(r.last_event_at), events_url: deliveryUrl(req, r.id) });

const connectBody = z.strictObject({
  system: z.literal("stripe", { error: "system must be stripe. Other payment systems are in early access." }),
  signing_secret: z.string().regex(/^whsec_[A-Za-z0-9+/=]{16,200}$/, "signing_secret must be the endpoint's signing secret from Stripe, starting whsec_."),
});

/** Connects a payment system to this workspace and mode. Its signing secret is sealed before it reaches the database. */
export const connectPayments = endpoint(async (req: Request) => {
  const { db, caller } = await authenticate(req, PERSON_SCOPE, "other");
  const body = parse(connectBody, await readJson(req));
  const id = newId("con");
  let sealed: string;
  try {
    sealed = seal(body.signing_secret, id);
  } catch (e) {
    if (e instanceof SecretsNotConfigured) throw notReady();
    throw e;
  }
  const hint = `whsec_…${body.signing_secret.slice(-4)}`;
  const row = await asCaller(db, caller, async (tx) => {
    const answer = (await tx.query<{ r: number }>("SELECT warg_connect_payments($1, $2, $3, $4, $5) AS r", [id, body.system, sealed, hint, caller.person!.id])).rows[0]!.r;
    if (Number(answer) === -1) throw new ApiError("forbidden", "Connecting a payment system needs someone with no limit on at least one kind of action.");
    if (Number(answer) === -2) throw new ApiError("invalid_request", "Stripe is already connected here. Disconnect it first to use another endpoint.", "system");
    await appendEvent(tx, caller, { type: "connection.created", subject: id, occurredAt: new Date(), payload: { system: body.system, hint, changed_by: caller.person!.id } });
    return (await tx.query<ConnectionRow>("SELECT id, system, hint, created_by, created_at, last_event_at FROM payment_connections WHERE id = $1", [id])).rows[0]!;
  });
  return json(formatConnection(req, row), 201);
});

export const listConnections = endpoint(async (req: Request) => {
  const { db, caller } = await authenticate(req, "records:read", "other");
  const rows = await asCaller(db, caller, async (tx) => (await tx.query<ConnectionRow>("SELECT id, system, hint, created_by, created_at, last_event_at FROM payment_connections WHERE revoked_at IS NULL ORDER BY created_at")).rows);
  return json({ data: rows.map((r) => formatConnection(req, r)) });
});

export const disconnectPayments = endpoint(async (req: Request, ctx: IdCtx) => {
  const { db, caller } = await authenticate(req, PERSON_SCOPE, "other");
  const { id } = await ctx.params;
  await asCaller(db, caller, async (tx) => {
    const answer = (await tx.query<{ r: number | null }>("SELECT warg_disconnect_payments($1, $2) AS r", [id, caller.person!.id])).rows[0]!.r;
    if (answer === null) throw new ApiError("not_found", `No connection ${id} here.`);
    if (Number(answer) === -1) throw new ApiError("forbidden", "Disconnecting a payment system needs someone with no limit on at least one kind of action.");
    await appendEvent(tx, caller, { type: "connection.revoked", subject: id, occurredAt: new Date(), payload: { changed_by: caller.person!.id } });
  });
  return json({ id, object: "connection", revoked: true });
});

const refundObject = z.object({
  id: z.string().min(1).max(255),
  amount: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER),
  currency: z.string().min(3).max(3),
  status: z.string().max(32).nullish(),
  created: z.number().int(),
  metadata: z.record(z.string(), z.string()).nullish(),
});
const stripeEvent = z.object({
  id: z.string().min(1).max(255),
  type: z.string().max(100),
  livemode: z.boolean(),
  created: z.number().int(),
  data: z.object({ object: z.unknown() }),
});

/**
 * What Stripe sends to a connection's events address. Nobody signs in: the signature, made with the endpoint's secret,
 * is the proof it came from Stripe, and nothing is read or kept before it checks. Each event is kept once, however often
 * it arrives, and goes on the record.
 */
export const receiveStripeEvent = endpoint(async (req: Request, ctx: IdCtx) => {
  const { id } = await ctx.params;
  const text = await req.text();
  if (text.length > MAX_DELIVERY) throw new ApiError("invalid_request", "The delivery is too large.");
  const db = await getDb();
  const conn = (await db.query<{ workspace_id: string; mode: Mode; system: string; secret_sealed: string }>("SELECT * FROM warg_payment_connection($1)", [id])).rows[0];
  if (!conn || conn.system !== "stripe") throw new ApiError("not_found", "No working connection at this address.");
  let secret: string;
  try {
    secret = open(conn.secret_sealed, id);
  } catch (e) {
    if (e instanceof SecretsNotConfigured) throw notReady();
    throw e;
  }
  if (!verifyStripeSignature(text, req.headers.get("stripe-signature"), secret)) throw new ApiError("unauthorized", "The Stripe-Signature header does not match this connection's signing secret.");

  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new ApiError("invalid_request", "The delivery must be valid JSON.");
  }
  if (!storable(raw)) throw new ApiError("invalid_request", "The delivery contains text that cannot be stored.");
  const event = parse(stripeEvent, raw);
  if (event.livemode !== (conn.mode === "live")) throw new ApiError("invalid_request", `This connection is for ${conn.mode} mode, and the event is from ${event.livemode ? "live" : "test"} mode.`);
  if (!STRIPE_REFUND_EVENTS.includes(event.type)) return json({ received: true, kept: false });

  const refund = parse(refundObject, event.data.object);
  const status: PaymentStatus = STATUSES.includes(refund.status as PaymentStatus) ? (refund.status as PaymentStatus) : event.type === "refund.failed" ? "failed" : "pending";
  const action = refund.metadata?.warg_action?.slice(0, 64) || null;
  const customer = refund.metadata?.warg_customer?.slice(0, 128) || null;
  const occurredAt = new Date(event.created * 1000);
  const currency = refund.currency.toLowerCase();

  const kept = await asCaller(db, { workspaceId: conn.workspace_id, mode: conn.mode }, async (tx) => {
    const inserted = await tx.query(
      "INSERT INTO payment_events (workspace_id, mode, id, connection_id, external_id, type, ref, amount, currency, customer, action_id, status, occurred_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13) ON CONFLICT (workspace_id, mode, external_id) DO NOTHING RETURNING id",
      [conn.workspace_id, conn.mode, newId("pev"), id, event.id, event.type, refund.id, refund.amount, currency, customer, action, status, occurredAt],
    );
    if (!inserted.rows.length) return false;
    await tx.query("UPDATE payment_connections SET last_event_at = now() WHERE id = $1", [id]);
    await appendEvent(tx, { workspaceId: conn.workspace_id, mode: conn.mode }, { type: "payment.reported", subject: refund.id, occurredAt, payload: { system: "stripe", connection: id, event: event.id, type: event.type, amount: refund.amount, currency, status, action, customer } });
    return true;
  });
  return json({ received: true, kept });
});

async function checksFor(tx: Tx) {
  const actions = (
    await tx.query<{ id: string; type: string; amount: string | number | null; currency: string | null; customer: string | null; status: string; decision_id: string | null; decided_at: unknown; watch_only: boolean | null; would_have: string | null; instead_amount: string | number | null }>(
      `SELECT a.id, a.type, a.amount, a.currency, a.customer, a.status, d.id AS decision_id, d.decided_at, d.watch_only, d.would_have->>'outcome' AS would_have, (d.instead->>'amount')::bigint AS instead_amount
       FROM actions a LEFT JOIN decisions d ON d.workspace_id = a.workspace_id AND d.id = a.decision_id
       WHERE a.type = ANY ($1) AND a.created_at > now() - make_interval(days => $2) ORDER BY a.created_at DESC LIMIT $3`,
      [RECONCILED_TYPES, CHECK_DAYS, MAX_ROWS],
    )
  ).rows.map(
    (r): AnsweredAction => ({
      id: r.id,
      type: r.type,
      amount: r.amount === null ? null : Number(r.amount),
      currency: r.currency,
      customer: r.customer,
      status: r.status,
      approvedAmount: r.instead_amount !== null ? Number(r.instead_amount) : r.amount === null ? null : Number(r.amount),
      decisionId: r.decision_id,
      decidedAt: iso(r.decided_at),
      watchOnly: !!r.watch_only,
      wouldHave: r.would_have,
    }),
  );
  const payments = (
    await tx.query<{ ref: string; amount: string | number; currency: string; customer: string | null; action_id: string | null; status: PaymentStatus; occurred_at: unknown }>(
      "SELECT ref, amount, currency, customer, action_id, status, occurred_at FROM payment_events WHERE occurred_at > now() - make_interval(days => $1) ORDER BY occurred_at DESC LIMIT $2",
      [CHECK_DAYS, MAX_ROWS],
    )
  ).rows.map((r): Payment => ({ system: "Stripe", ref: r.ref, amount: Number(r.amount), currency: r.currency, customer: r.customer, action: r.action_id, status: r.status, occurredAt: iso(r.occurred_at)! }));
  const explanations = new Map(
    (await tx.query<{ check_id: string; note: string; explained_by: string; explained_at: unknown }>("SELECT DISTINCT ON (check_id) check_id, note, explained_by, explained_at FROM money_explanations ORDER BY check_id, explained_at DESC")).rows.map((e) => [e.check_id, { note: e.note, by: e.explained_by, at: iso(e.explained_at) }]),
  );
  return reconcile(actions, payments).map((c: MoneyCheck) => {
    const explanation = explanations.get(c.id);
    return { object: "money_check", ...c, ...(c.status === "exception" && explanation ? { status: "explained" as const, explanation } : {}) };
  });
}

/** Every refund a payment system reported, matched against what Warg approved, with the exceptions a person must look at. */
export const listMoneyChecks = endpoint(async (req: Request) => {
  const { db, caller } = await authenticate(req, "records:read", "other");
  const out = await asCaller(db, caller, async (tx) => {
    const connected = (await tx.query<{ system: string }>("SELECT system FROM payment_connections WHERE revoked_at IS NULL")).rows.map((r) => r.system);
    return { connected, data: await checksFor(tx) };
  });
  return json(out);
});

const explainBody = z.strictObject({ note: z.string().trim().min(1, "Say why it is all right.").max(1000) });

/** A person says why an exception is all right. It stays on the record and in the month's report. */
export const explainMoneyCheck = endpoint(async (req: Request, ctx: IdCtx) => {
  const { db, caller } = await authenticate(req, PERSON_SCOPE, "other");
  const { id } = await ctx.params;
  const { note } = parse(explainBody, await readJson(req));
  const out = await asCaller(db, caller, async (tx) => {
    const check = (await checksFor(tx)).find((c) => c.id === id);
    if (!check) throw new ApiError("not_found", `No money check ${id} here.`);
    if (check.status !== "exception" && check.status !== "explained") throw new ApiError("invalid_request", "Only an exception needs explaining.");
    const now = new Date();
    await tx.query("INSERT INTO money_explanations (workspace_id, mode, id, check_id, note, explained_by, explained_at) VALUES ($1, $2, $3, $4, $5, $6, $7)", [caller.workspaceId, caller.mode, newId("mex"), id, note, caller.person!.id, now]);
    await appendEvent(tx, caller, { type: "money.explained", subject: id, occurredAt: now, payload: { check: check.check, action: check.action, ref: check.ref, note, changed_by: caller.person!.id } });
    return { ...check, status: "explained" as const, explanation: { note, by: caller.person!.id, at: now.toISOString() } };
  });
  return json(out);
});
