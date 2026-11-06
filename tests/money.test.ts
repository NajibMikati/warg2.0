import { randomBytes } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { createSession } from "@/server/admin";
import { NOT_PAID_AFTER_DAYS, reconcile, type AnsweredAction, type Payment } from "@/server/core/reconcile";
import { open, seal } from "@/server/core/secret-box";
import { signStripePayload, verifyStripeSignature } from "@/server/core/stripe-signature";
import { call, check, dispatch, setup, type Setup } from "./helpers";

process.env.WARG_SECRETS_KEY ??= randomBytes(32).toString("base64");

const DAY = 86_400_000;
const at = (days: number) => new Date(Date.UTC(2026, 10, 1) + days * DAY).toISOString();
const act = (o: Partial<AnsweredAction> = {}): AnsweredAction => ({ id: "act_1", type: "refund", amount: 5000, currency: "usd", customer: "cus_a", status: "approved", approvedAmount: 5000, decisionId: "dec_1", decidedAt: at(0), watchOnly: false, wouldHave: null, ...o });
const pay = (o: Partial<Payment> = {}): Payment => ({ system: "Stripe", ref: "re_1", amount: 5000, currency: "usd", customer: "cus_a", action: "act_1", status: "succeeded", occurredAt: at(0.1), ...o });
const only = (actions: AnsweredAction[], payments: Payment[]) => reconcile(actions, payments, new Date(at(1)));

describe("matching what was paid to what was approved", () => {
  it("matches a refund to the action it names", () => {
    expect(only([act()], [pay()])).toMatchObject([{ id: "stripe:re_1", check: "matched", status: "matched", matched_by: "reference", decision: "dec_1" }]);
  });
  it("flags a different amount, a second payment, and a different customer", () => {
    expect(only([act()], [pay({ amount: 7000 })])[0]).toMatchObject({ check: "amount_differs", status: "exception", warg_amount: 5000, system_amount: 7000 });
    const twice = only([act()], [pay(), pay({ ref: "re_2", occurredAt: at(0.2) })]);
    expect(twice.find((c) => c.ref === "re_2")).toMatchObject({ check: "executed_twice", status: "exception" });
    expect(twice.find((c) => c.ref === "re_1")).toMatchObject({ check: "matched" });
    expect(only([act()], [pay({ customer: "cus_b" })])[0]).toMatchObject({ check: "recipient_differs" });
  });
  it("uses the amount a person changed it to", () => {
    expect(only([act({ approvedAmount: 4000 })], [pay({ amount: 4000 })])[0]!.check).toBe("matched");
  });
  it("calls a payment with no approval behind it what it is", () => {
    expect(only([], [pay()])[0]).toMatchObject({ check: "no_valid_approval", status: "exception", action: "act_1" });
    expect(only([act({ status: "rejected" })], [pay()])[0]!.check).toBe("no_valid_approval");
    expect(only([act({ status: "waiting" })], [pay()])[0]!.check).toBe("no_valid_approval");
  });
  it("in Watch only, counts only what Warg would have approved", () => {
    expect(only([act({ watchOnly: true, wouldHave: "send_to_person" })], [pay()])[0]!.check).toBe("no_valid_approval");
    expect(only([act({ watchOnly: true })], [pay()])[0]!.check).toBe("matched");
  });
  it("without a reference, matches the same amount to the same customer, closest first, once", () => {
    const actions = [act({ id: "act_old", decidedAt: at(-2) }), act({ id: "act_new", decidedAt: at(0) })];
    const out = only(actions, [pay({ action: null, ref: "re_a" }), pay({ action: null, ref: "re_b", occurredAt: at(0.3) })]);
    expect(out.find((c) => c.ref === "re_a")).toMatchObject({ action: "act_new", matched_by: "amount_and_customer", check: "matched" });
    expect(out.find((c) => c.ref === "re_b")).toMatchObject({ action: "act_old", check: "matched" });
    expect(only([act({ decidedAt: at(-20) })], [pay({ action: null })])[0]!.check).toBe("no_valid_approval");
    expect(only([act({ customer: null })], [pay({ action: null })])[0]!.check).toBe("no_valid_approval");
  });
  it("uses each refund's latest status, keeps pending apart, and leaves out failed ones", () => {
    expect(only([act()], [pay({ status: "pending" })])[0]).toMatchObject({ status: "pending" });
    expect(only([act()], [pay({ status: "pending" }), pay({ status: "succeeded", occurredAt: at(0.2) })])).toHaveLength(1);
    expect(only([act()], [pay({ status: "succeeded" }), pay({ status: "failed", occurredAt: at(0.2) })]).some((c) => c.ref === "re_1")).toBe(false);
  });
  it(`says when an approved refund has gone unpaid for ${NOT_PAID_AFTER_DAYS} days, without calling it an exception`, () => {
    expect(reconcile([act()], [], new Date(at(1)))).toHaveLength(0);
    expect(reconcile([act()], [], new Date(at(NOT_PAID_AFTER_DAYS + 1)))[0]).toMatchObject({ check: "not_paid", status: "pending", action: "act_1" });
  });
});

describe("Stripe signatures", () => {
  const secret = "whsec_test_secret_value_123456";
  const body = '{"id":"evt_1"}';
  it("accepts what Stripe signed, and any of several signatures", () => {
    expect(verifyStripeSignature(body, signStripePayload(body, secret), secret)).toBe(true);
    const t = Math.floor(Date.now() / 1000);
    const real = signStripePayload(body, secret, t).split(",v1=")[1];
    expect(verifyStripeSignature(body, `t=${t},v1=${"0".repeat(64)},v1=${real}`, secret)).toBe(true);
  });
  it("refuses another secret, a changed body, an old timestamp and a missing header", () => {
    expect(verifyStripeSignature(body, signStripePayload(body, "whsec_other_secret_value_99"), secret)).toBe(false);
    expect(verifyStripeSignature(body + " ", signStripePayload(body, secret), secret)).toBe(false);
    expect(verifyStripeSignature(body, signStripePayload(body, secret, Math.floor(Date.now() / 1000) - 3600), secret)).toBe(false);
    expect(verifyStripeSignature(body, null, secret)).toBe(false);
    expect(verifyStripeSignature(body, "t=abc,v1=xyz", secret)).toBe(false);
  });
});

describe("sealed secrets", () => {
  it("open only with the same key and on the same row", () => {
    const s = seal("whsec_abc", "con_1");
    expect(s).not.toContain("whsec_abc");
    expect(open(s, "con_1")).toBe("whsec_abc");
    expect(() => open(s, "con_2")).toThrow();
  });
});

describe("the Stripe connection, end to end", () => {
  let s: Setup;
  let priya: string;
  let maya: string;
  const secret = "whsec_" + randomBytes(24).toString("base64").replace(/[^A-Za-z0-9]/g, "a");
  let conn: { id: string; events_url: string; hint: string };
  let n = 0;

  const deliver = (connId: string, o: { type?: string; livemode?: boolean; refund?: Record<string, unknown>; id?: string; sign?: string } = {}) => {
    const event = { id: o.id ?? `evt_${++n}`, object: "event", type: o.type ?? "refund.created", livemode: o.livemode ?? true, created: Math.floor(Date.now() / 1000), data: { object: { id: "re_x", object: "refund", amount: 5000, currency: "usd", status: "succeeded", created: Math.floor(Date.now() / 1000), metadata: {}, ...o.refund } } };
    const body = JSON.stringify(event);
    return dispatch(new Request(`http://warg.test/v1/connections/${connId}/events`, { method: "POST", headers: { "Stripe-Signature": signStripePayload(body, o.sign ?? secret), "Content-Type": "application/json" }, body }));
  };

  beforeAll(async () => {
    s = await setup();
    priya = (await createSession(s.db, s.workspace, "usr_priya", "live")).token;
    maya = (await createSession(s.db, s.workspace, "usr_maya", "live")).token;
  });

  it("is connected by someone with no limit, never by an API key or someone with one", async () => {
    expect((await call(s.liveKey, "POST", "/v1/connections", { system: "stripe", signing_secret: secret })).status).toBe(403);
    expect((await call(maya, "POST", "/v1/connections", { system: "stripe", signing_secret: secret })).status).toBe(403);
    expect((await call(priya, "POST", "/v1/connections", { system: "stripe", signing_secret: "sk_live_nope" })).status).toBe(400);
    const res = await call(priya, "POST", "/v1/connections", { system: "stripe", signing_secret: secret });
    expect(res.status).toBe(201);
    conn = await res.json();
    expect(conn.events_url).toBe(`http://warg.test/v1/connections/${conn.id}/events`);
    expect(conn.hint).toBe(`whsec_…${secret.slice(-4)}`);
    expect((await call(priya, "POST", "/v1/connections", { system: "stripe", signing_secret: secret })).status).toBe(400);
  });

  it("keeps the secret sealed, and out of the request's reach", async () => {
    const { rows } = await s.db.query<{ secret_sealed: string }>("SELECT secret_sealed FROM payment_connections");
    expect(rows[0]!.secret_sealed).not.toContain(secret);
    const listed = await (await call(priya, "GET", "/v1/connections")).text();
    expect(listed).not.toContain(secret);
    expect(listed).not.toContain(rows[0]!.secret_sealed);
    await expect(
      s.db.transaction(async (tx) => {
        await tx.query("SET LOCAL ROLE warg_app");
        await tx.query("SELECT set_config('warg.workspace_id', $1, true), set_config('warg.mode', 'live', true)", [s.workspace]);
        await tx.query("SELECT secret_sealed FROM payment_connections");
      }),
    ).rejects.toThrow();
  });

  it("refuses a delivery Stripe did not sign, or from the other mode", async () => {
    expect((await deliver(conn.id, { sign: "whsec_someone_else_entirely_00" })).status).toBe(401);
    expect((await deliver(conn.id, { livemode: false })).status).toBe(400);
    expect((await deliver("con_nothing")).status).toBe(404);
  });

  it("keeps each event once, puts it on the record, and leaves other event types alone", async () => {
    const before = Number((await s.db.query<{ n: number }>("SELECT count(*)::int AS n FROM record_events WHERE type = 'payment.reported'")).rows[0]!.n);
    const first = await deliver(conn.id, { id: "evt_same", refund: { id: "re_once" } });
    expect(await first.json()).toEqual({ received: true, kept: true });
    expect(await (await deliver(conn.id, { id: "evt_same", refund: { id: "re_once" } })).json()).toEqual({ received: true, kept: false });
    expect(await (await deliver(conn.id, { type: "customer.created" })).json()).toEqual({ received: true, kept: false });
    expect(Number((await s.db.query<{ n: number }>("SELECT count(*)::int AS n FROM record_events WHERE type = 'payment.reported'")).rows[0]!.n)).toBe(before + 1);
  });

  it("matches a refund to the check that approved it, and flags one with no approval", async () => {
    const approved = (await check(s.liveKey, { agent: "agt_support", action: "refund", amount: 4200, customer: "cus_money" })).body;
    expect(approved.outcome).toBe("approve");
    await deliver(conn.id, { refund: { id: "re_good", amount: 4200, metadata: { warg_action: approved.id, warg_customer: "cus_money" } } });
    await deliver(conn.id, { refund: { id: "re_rogue", amount: 99000, metadata: { warg_customer: "cus_nobody" } } });
    const { connected, data } = await (await call(priya, "GET", "/v1/money")).json();
    expect(connected).toEqual(["stripe"]);
    expect(data.find((c: { ref: string }) => c.ref === "re_good")).toMatchObject({ check: "matched", action: approved.id, decision: approved.decision, matched_by: "reference" });
    expect(data.find((c: { ref: string }) => c.ref === "re_rogue")).toMatchObject({ check: "no_valid_approval", status: "exception" });
    expect((await call(s.liveKey, "GET", "/v1/money")).status).toBe(200);
  });

  it("lets a person explain an exception, once it is one, on the record", async () => {
    expect((await call(priya, "POST", `/v1/money/${encodeURIComponent("stripe:re_good")}/explain`, { note: "Fine" })).status).toBe(400);
    expect((await call(s.liveKey, "POST", `/v1/money/${encodeURIComponent("stripe:re_rogue")}/explain`, { note: "Fine" })).status).toBe(403);
    const res = await call(priya, "POST", `/v1/money/${encodeURIComponent("stripe:re_rogue")}/explain`, { note: "Refunded by hand after a chargeback." });
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ status: "explained", explanation: { note: "Refunded by hand after a chargeback.", by: "usr_priya" } });
    const { data } = await (await call(priya, "GET", "/v1/money")).json();
    expect(data.find((c: { ref: string }) => c.ref === "re_rogue").status).toBe("explained");
    const { rows } = await s.db.query<{ type: string }>("SELECT type FROM record_events ORDER BY seq DESC LIMIT 1");
    expect(rows[0]!.type).toBe("money.explained");
  });

  it("keeps live and test apart", async () => {
    const test = (await createSession(s.db, s.workspace, "usr_priya", "test")).token;
    expect((await (await call(test, "GET", "/v1/money")).json()).data).toEqual([]);
    expect((await (await call(test, "GET", "/v1/connections")).json()).data).toEqual([]);
  });

  it("stops taking deliveries once disconnected, and only someone with no limit may disconnect", async () => {
    expect((await call(maya, "DELETE", `/v1/connections/${conn.id}`)).status).toBe(403);
    expect((await call(priya, "DELETE", `/v1/connections/${conn.id}`)).status).toBe(200);
    expect((await deliver(conn.id)).status).toBe(404);
    expect((await call(priya, "DELETE", `/v1/connections/${conn.id}`)).status).toBe(404);
    expect((await call(priya, "POST", "/v1/connections", { system: "stripe", signing_secret: secret })).status).toBe(201);
  });
});
