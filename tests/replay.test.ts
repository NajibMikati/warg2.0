import { beforeAll, describe, expect, it } from "vitest";
import { createSession } from "@/server/admin";
import { readReplayFile, parseCsv } from "@/lib/replay-file";
import { call, check, setup, type Setup } from "./helpers";

let s: Setup;
let priya: string;
const past = (o: Record<string, unknown>) => ({ occurred_at: "2026-09-14T15:30:00Z", agent: "agt_support", action: "refund", amount: 20000, ...o });
const replay = (b: unknown, token = priya) => call(token, "POST", "/v1/replays", b);

beforeAll(async () => {
  s = await setup();
  priya = (await createSession(s.db, s.workspace, "usr_priya", "live")).token;
});

describe("replay", () => {
  it("answers as a real check would, using the engine that answers them", async () => {
    const real = (await check(s.liveKey, { agent: "agt_support", action: "refund", amount: 900000, customer: "cus_r" })).body;
    const res = await replay({ source: "file", actions: [past({ amount: 900000, customer: "cus_r" })] });
    expect(res.status).toBe(201);
    const { id } = await res.json();
    const run = await (await call(priya, "GET", `/v1/replays/${id}`)).json();
    expect(run.items[0]).toMatchObject({ outcome: real.outcome, reason: real.reason, amount: 900000, customer: "cus_r" });
  });
  it("changes nothing: no action, no decision, and only the run goes on the record", async () => {
    const count = async (t: string) => Number((await s.db.query<{ n: number }>(`SELECT count(*)::int AS n FROM ${t}`)).rows[0]!.n);
    const [actions, decisions, events] = [await count("actions"), await count("decisions"), await count("record_events")];
    expect((await replay({ source: "file", actions: [past({}), past({ amount: 900000 })] })).status).toBe(201);
    expect(await count("actions")).toBe(actions);
    expect(await count("decisions")).toBe(decisions);
    expect(await count("record_events")).toBe(events + 1);
    const { rows } = await s.db.query<{ type: string; payload: { changed_by: string; actions: number } }>("SELECT type, payload FROM record_events ORDER BY seq DESC LIMIT 1");
    expect(rows[0]).toMatchObject({ type: "replay.run", payload: { changed_by: "usr_priya", actions: 2 } });
  });
  it("does not keep the facts it was given", async () => {
    const res = await replay({ source: "file", actions: [past({ facts: { customer_note: "secret-note-text" } })] });
    expect(res.status).toBe(201);
    const { rows } = await s.db.query<{ t: string }>("SELECT row_to_json(replay_items)::text AS t FROM replay_items");
    expect(rows.map((r) => r.t).join()).not.toContain("secret-note-text");
  });
  it("uses facts to decide, and sends to a person when a needed fact is missing", async () => {
    const ask = async (facts?: Record<string, number>) => {
      const { id } = await (await replay({ source: "file", actions: [past({ action: "discount", amount: 1000, agent: "agt_sales", ...(facts ? { facts } : {}) })] })).json();
      return (await (await call(priya, "GET", `/v1/replays/${id}`)).json()).items[0].outcome;
    };
    expect(await ask()).toBe("send_to_person");
    expect(await ask({ rate: 5 })).not.toBe("send_to_person");
  });
  it("treats a paused or watching agent as deciding, because it asks what the rules say", async () => {
    await call(s.liveKey, "PATCH", "/v1/agents/agt_phone", { status: "paused" });
    const { id } = await (await replay({ source: "file", actions: [past({ agent: "agt_phone", amount: 100 })] })).json();
    const item = (await (await call(priya, "GET", `/v1/replays/${id}`)).json()).items[0];
    expect(item.reason).not.toContain("paused");
    await call(s.liveKey, "PATCH", "/v1/agents/agt_phone", { status: "active" });
  });
  it("replays what is already on the record", async () => {
    await check(s.liveKey, { agent: "agt_support", action: "refund", amount: 12300, customer: "cus_rec" });
    const res = await replay({ source: "record" });
    expect(res.status).toBe(201);
    const run = await (await call(priya, "GET", `/v1/replays/${(await res.json()).id}`)).json();
    expect(run.source).toBe("record");
    expect(run.items.some((i: { customer: string }) => i.customer === "cus_rec")).toBe(true);
  });
  it("skips rows it cannot use and says which, and fails if none can be used", async () => {
    const res = await replay({ source: "file", actions: [past({}), past({ agent: "agt_nobody" }), past({ amount: undefined })] });
    expect(await res.json()).toMatchObject({ actions: 1, skipped: 2, problems: [{ row: 2 }, { row: 3 }] });
    expect((await replay({ source: "file", actions: [past({ agent: "agt_nobody" })] })).status).toBe(400);
  });
  it("refuses a run that is too long, and bad rows, with a clear reason", async () => {
    expect((await replay({ source: "file", actions: Array.from({ length: 5001 }, () => past({})) })).status).toBe(400);
    expect((await replay({ source: "file", actions: [past({ occurred_at: "yesterday" })] })).status).toBe(400);
    expect((await replay({ source: "nonsense" })).status).toBe(400);
  });
  it("needs a signed-in person, and keeps live and test apart", async () => {
    expect((await replay({ source: "record" }, s.liveKey)).status).toBe(403);
    const { id } = await (await replay({ source: "file", actions: [past({})] })).json();
    const test = (await createSession(s.db, s.workspace, "usr_priya", "test")).token;
    expect((await call(test, "GET", `/v1/replays/${id}`)).status).toBe(404);
  });
  it("lists runs newest first", async () => {
    const { data } = await (await call(priya, "GET", "/v1/replays")).json();
    expect(data.length).toBeGreaterThan(1);
    expect(new Date(data[0].created_at).getTime()).toBeGreaterThanOrEqual(new Date(data[1].created_at).getTime());
  });
});

describe("reading a history file", () => {
  const agents = [{ id: "agt_support", name: "Support agent" }];
  const types = [{ id: "refund", label: "Refund" }, { id: "store_credit", label: "Store credit" }, { id: "access_grant", label: "Access grant" }];

  it("reads quotes, doubled quotes, line breaks in cells and a spreadsheet's byte order mark", () => {
    expect(parseCsv('﻿a,b\r\n"x, y","say ""hi"""\n"two\nlines",z\n')).toEqual([["a", "b"], ["x, y", 'say "hi"'], ["two\nlines", "z"]]);
  });
  it("accepts names and labels as well as ids, dollars with symbols, and keeps other columns as facts", () => {
    const r = readReplayFile("Occurred At,Agent,Action,Amount,Customer,customer_tenure_years,message\n2026-09-14,Support agent,Store credit,\"$1,200.50\",cus_1,3,Hello\n", agents, types);
    expect(r.problems).toEqual([]);
    expect(r.actions[0]).toMatchObject({ agent: "agt_support", action: "store_credit", amount: 120050, customer: "cus_1", facts: { customer_tenure_years: 3, message: "Hello" } });
  });
  it("names each bad line by the number a person sees", () => {
    const r = readReplayFile("occurred_at,agent,action,amount\nnot a date,agt_support,refund,5\n2026-09-14,Nobody,refund,5\n2026-09-14,agt_support,flying,5\n2026-09-14,agt_support,refund,\n2026-09-14,agt_support,refund,abc\n2026-09-14,agt_support,refund,5\n", agents, types);
    expect(r.actions).toHaveLength(1);
    expect(r.total).toBe(6);
    expect(r.problems.map((p) => p.line)).toEqual([2, 3, 4, 5, 6]);
  });
  it("allows an action with no amount where none is needed", () => {
    expect(readReplayFile("occurred_at,agent,action\n2026-09-14,agt_support,access_grant\n", agents, types).problems).toEqual([]);
  });
  it("says which columns are missing", () => {
    expect(readReplayFile("agent\nx\n", agents, types).problems[0]!.message).toContain("occurred_at, action");
  });
});
