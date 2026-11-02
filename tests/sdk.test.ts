import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { Warg, WargError, WargUnreachableError } from "@/packages/sdk/src";
import { dispatch, setup, type Setup } from "./helpers";

let s: Setup;
beforeAll(async () => {
  s = await setup();
});
afterAll(() => s.db.close());

/** The real API, reached through the SDK's own fetch path. */
const api: typeof fetch = (input, init) => dispatch(new Request(input as string, init));
const client = (over = {}) => new Warg({ apiKey: s.testKey, baseUrl: "http://warg.test", fetch: api, ...over });
const params = { agent: "agt_support", action: "refund", amount: 30000 } as const;

describe("check", () => {
  it("returns the API's answer", async () => {
    const r = await client().check(params);
    expect(r.outcome).toBe("approve");
    expect(r.id).toMatch(/^act_/);
  });
  it("throws a useful error and does not retry a mistake", async () => {
    const f = vi.fn(api);
    const err = await client({ fetch: f }).check({ ...params, agent: "agt_nobody" }).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(WargError);
    expect(err).toMatchObject({ status: 404, code: "not_found", param: "agent" });
    expect((err as WargError).requestId).toMatch(/^req_/);
    expect(f).toHaveBeenCalledTimes(1);
  });
  it("a key of your own survives a restart: two clients, one action", async () => {
    const idempotencyKey = `refund:${crypto.randomUUID()}`;
    const first = await client().check(params, { idempotencyKey });
    const second = await client().check(params, { idempotencyKey });
    expect(second.id).toBe(first.id);
  });
  it("needs a key", () => {
    vi.stubEnv("WARG_API_KEY", "");
    expect(() => new Warg({ fetch: api })).toThrow(/API key/);
    vi.unstubAllEnvs();
  });
});

describe("retries", () => {
  it("retries a lost response with the same key, so one action results", async () => {
    let first = true;
    const f: typeof fetch = async (input, init) => {
      const res = await api(input, init);
      if (first) {
        first = false;
        throw new TypeError("connection lost after the server answered");
      }
      return res;
    };
    const { rows: before } = await s.db.query<{ n: number }>("SELECT count(*)::int AS n FROM actions");
    const r = await client({ fetch: f }).check(params);
    const { rows: after } = await s.db.query<{ n: number }>("SELECT count(*)::int AS n FROM actions");
    expect(r.outcome).toBe("approve");
    expect(after[0]!.n).toBe(before[0]!.n + 1);
  });
  it("waits for Retry-After on a 429", async () => {
    let calls = 0;
    const f: typeof fetch = async (input, init) => (++calls === 1 ? new Response(JSON.stringify({ error: { code: "rate_limited", message: "x" } }), { status: 429, headers: { "Retry-After": "1" } }) : api(input, init));
    const started = Date.now();
    await client({ fetch: f }).check(params);
    expect(Date.now() - started).toBeGreaterThanOrEqual(950);
  });
  it("uses a new key for a new check", async () => {
    const keys: (string | null)[] = [];
    const f: typeof fetch = (input, init) => {
      keys.push(new Headers(init?.headers).get("idempotency-key"));
      return api(input, init);
    };
    const w = client({ fetch: f });
    await w.check(params);
    await w.check(params);
    expect(new Set(keys).size).toBe(2);
  });
});

describe("when Warg cannot be reached", () => {
  const down: typeof fetch = async () => {
    throw new TypeError("network down");
  };
  it("holds by default, so the agent cannot act unchecked", async () => {
    await expect(client({ fetch: down, maxRetries: 1 }).check(params)).rejects.toBeInstanceOf(WargUnreachableError);
  });
  it("holds on repeated server errors too", async () => {
    const broken: typeof fetch = async () => new Response(JSON.stringify({ error: { code: "server_error", message: "x" } }), { status: 500 });
    await expect(client({ fetch: broken, maxRetries: 0 }).check(params)).rejects.toBeInstanceOf(WargUnreachableError);
  });
  it("goes ahead only when told to, says it is unrecorded, and tells you", async () => {
    const noted = vi.fn();
    const r = await client({ fetch: down, maxRetries: 0, onUnreachable: "allow", onUnrecorded: noted }).check(params);
    expect(r).toMatchObject({ outcome: "approve", unrecorded: true, id: null });
    expect(noted).toHaveBeenCalledWith(params);
  });
  it("does not go ahead on a mistake, even when set to allow", async () => {
    await expect(client({ onUnreachable: "allow" }).check({ ...params, agent: "agt_nobody" })).rejects.toBeInstanceOf(WargError);
  });
});

describe("reads", () => {
  it("retrieves what a check created", async () => {
    const w = client();
    const r = await w.check(params);
    expect((await w.actions.retrieve(r.id!)).status).toBe("approved");
    expect((await w.decisions.retrieve(r.decision!)).action).toBe(r.id);
  });
  it("iterates across pages", async () => {
    const w = client();
    let n = 0;
    for await (const a of w.actions.iterate({ limit: 2 })) {
      expect(a.object).toBe("action");
      n++;
    }
    expect(n).toBeGreaterThan(2);
  });
  it("updates an agent and verifies the record", async () => {
    const w = client();
    expect((await w.agents.update("agt_sales", { limits: { discount: 5 } })).limits.discount).toBe(5);
    expect((await w.record.verify()).valid).toBe(true);
    expect((await w.agents.list()).data.length).toBeGreaterThan(1);
  });
});
