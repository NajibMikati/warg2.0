import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { agentQuestionEndpoints, errorCodes, examples, peopleEndpoints, RATE_LIMITS_DOC, recordEndpoints, resources, samples } from "@/content/api-spec";
import { allDocs } from "@/content/docs-nav";
import { RATE_LIMITS, SCOPES } from "@/server/api/auth";
import { ERROR_STATUS } from "@/server/api/http";
import { ACTION_TYPES } from "@/server/core/decide";
import { Warg } from "@/packages/sdk/src";
import { call, check, dispatch, setup, type Setup } from "./helpers";

/**
 * The docs against the code. If someone changes the API without the docs, or the docs without the API, this fails, so
 * what a developer reads is what runs.
 */
let s: Setup;
beforeAll(async () => {
  s = await setup();
});
afterAll(() => s.db.close());

const built = resources.filter((r) => r.built);
const keysOf = (o: object) => Object.keys(o).sort();

describe("the tables in the docs", () => {
  it("list exactly the errors the server returns", () => {
    expect(Object.fromEntries(errorCodes.map(([status, code]) => [code, Number(status)]))).toEqual(ERROR_STATUS);
  });
  it("state the limits the server enforces", () => expect(RATE_LIMITS_DOC).toEqual(RATE_LIMITS));
  it("list every scope", () => {
    const page = allDocs.find((d) => d.slug === "api/authentication")!;
    const text = JSON.stringify(page.blocks);
    for (const scope of SCOPES) expect(text).toContain(scope);
  });
  it("list every action type", () => {
    const field = resources[0]!.endpoints[0]!.params!.find((p) => p.name === "action")!;
    for (const a of ACTION_TYPES) expect(field.desc).toContain(`\`${a}\``);
  });
});

describe("the documented check", () => {
  const endpoint = resources[0]!.endpoints[0]!;
  it("gives the documented answer when sent to the real API", async () => {
    const res = await check(s.liveKey, endpoint.body);
    expect(res.status).toBe(200);
    const { id: _a, hash: _b, timeout_at: _t, ...real } = res.body;
    const { id: _c, hash: _d, timeout_at: _u, ...documented } = examples.check;
    expect(real).toEqual(documented);
  });
  it("has the documented fields, and none undocumented", async () => {
    const res = await check(s.liveKey, endpoint.body);
    const documented = resources[0]!.object.fields.map((f) => f.name);
    for (const k of Object.keys(res.body)) expect(documented, k).toContain(k);
  });
});

describe("the documented objects", () => {
  it("match real actions and decisions, field for field", async () => {
    const waiting = await check(s.liveKey, { agent: "agt_support", action: "refund", amount: 86000, customer: "cus_7HX2Q", metadata: { order: "1042" } });
    const action = (await (await call(s.liveKey, "GET", `/v1/actions/${waiting.body.id}`)).json()) as Record<string, unknown>;
    expect(keysOf(action)).toEqual(keysOf(examples.action));
    expect(action).toMatchObject({ summary: examples.action.summary, reason: examples.action.reason, assigned_to: examples.action.assigned_to, status: "waiting" });

    const done = await check(s.liveKey, { agent: "agt_support", action: "refund", amount: 1000 });
    const decision = (await (await call(s.liveKey, "GET", `/v1/decisions/${done.body.decision}`)).json()) as Record<string, unknown>;
    expect(keysOf(decision)).toEqual(keysOf(examples.decision));
    const documented = resources.find((r) => r.slug === "decisions")!.object.fields.map((f) => f.name);
    for (const k of ["outcome", "decided_by", "reason", "why", "policy", "policy_version", "policy_step", "watch_only", "decided_at", "hash"]) expect(documented, k).toContain(k);
  });
  it("match a real agent and a real record event", async () => {
    const agents = (await (await call(s.liveKey, "GET", "/v1/agents")).json()) as { data: object[] };
    expect(keysOf(agents.data[0]!)).toEqual(keysOf(examples.agent));
    const events = (await (await call(s.liveKey, "GET", "/v1/record/events")).json()) as { data: object[] };
    expect(keysOf(events.data[0]!)).toEqual(keysOf(examples.event));
    expect(keysOf((await (await call(s.liveKey, "GET", "/v1/record/verify")).json()) as object).filter((k) => k !== "first_invalid_seq" && k !== "problem")).toEqual(keysOf(examples.verification));
  });
});

describe("every built endpoint", () => {
  const all = [...built.flatMap((r) => r.endpoints), ...recordEndpoints, ...agentQuestionEndpoints];
  it.each([...all, ...peopleEndpoints].map((e) => [e.id, e] as const))("%s exists at its documented path", async (_id, e) => {
    const path = e.path.replace("{id}", e.id.startsWith("agents") ? "agt_support" : "none");
    const res = await dispatch(new Request(`http://warg.test${path}`, { method: e.method, headers: { Authorization: `Bearer ${s.testKey}` }, body: e.body ? JSON.stringify(e.body) : undefined }));
    expect(await res.text()).not.toBe("no route");
  });
  it.each(all.map((e) => [e.id, e] as const))("%s has a TypeScript sample that calls a real SDK method", (_id, e) => {
    const code = samples(e).find((x) => x.label === "TypeScript")!.code;
    const call = /warg\.([a-zA-Z]+)(?:\.([a-zA-Z]+))?\(/.exec(code)!;
    const w = new Warg({ apiKey: "wk_test_x" }) as unknown as Record<string, unknown>;
    const target = call[2] ? (w[call[1]!] as Record<string, unknown>)[call[2]] : w[call[1]!];
    expect(typeof target, code).toBe("function");
  });
});

describe("what the docs may claim", () => {
  it("marks every unbuilt resource as planned", () => {
    for (const r of resources.filter((x) => !x.built)) expect(allDocs.find((d) => d.slug === `api/${r.slug}`)?.planned, r.slug).toBe(true);
    for (const r of built) expect(allDocs.find((d) => d.slug === `api/${r.slug}`)?.planned, r.slug).toBeFalsy();
  });
  it("marks webhooks and the other SDKs as planned", () => {
    for (const slug of ["api/webhooks", "api/webhooks/events", "api/webhooks/signatures", "sdks/python", "sdks/go", "sdks/cli", "sdks/mcp"]) expect(allDocs.find((d) => d.slug === slug)?.planned, slug).toBe(true);
  });
  it("has a route for every built endpoint in app/v1", () => {
    const files: string[] = [];
    const walk = (dir: string) => readdirSync(dir).forEach((f) => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : files.push(join(dir, f))));
    walk("app/v1");
    for (const e of [...built.flatMap((r) => r.endpoints), ...recordEndpoints, ...peopleEndpoints, ...agentQuestionEndpoints]) {
      const file = join("app", e.path.replace("{id}", "[id]"), "route.ts");
      expect(files, e.path).toContain(file);
      expect(readFileSync(file, "utf8"), e.path).toContain(`as ${e.method}`);
      expect(new RegExp(`export \\{[^}]*as ${e.method}`).test(readFileSync(file, "utf8")), e.path).toBe(true);
    }
  });
});
