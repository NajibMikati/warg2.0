import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { addPerson, createApiKey, createSession, createWorkspace, setRole } from "@/server/admin";
import { call, check, setup, type Setup } from "./helpers";

let s: Setup;
beforeAll(async () => {
  s = await setup();
});
afterAll(() => s.db.close());

type Json = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const connect = async (who: string, body: unknown) => {
  const res = await call(who, "POST", "/v1/agents", body);
  return { status: res.status, body: (await res.json()) as Json };
};
const agent = async (who: string, id: string) => {
  const res = await call(who, "GET", `/v1/agents/${id}`);
  return { status: res.status, body: (await res.json()) as Json };
};

describe("connecting an agent", () => {
  it("with a key: starts in Watch only, shows no activity, then its first check is its first action", async () => {
    const made = await connect(s.testKey, { name: "Returns agent", vendor: "decagon", limits: { refund: 25000 } });
    expect(made.status).toBe(201);
    expect(made.body).toMatchObject({ object: "agent", name: "Returns agent", vendor: "decagon", watch_only: true, status: "active", limits: { refund: 25000 } });
    expect(made.body.id).toMatch(/^agt_returns_agent_[0-9a-f]{6}$/);

    const before = await agent(s.testKey, made.body.id);
    expect(before.body.activity).toEqual({ first_action_at: null, last_action_at: null, actions_30d: 0, first_action: null });

    const first = await check(s.testKey, { agent: made.body.id, action: "refund", amount: 4800, customer: "cus_7HX2Q" });
    expect(first.status).toBe(200);
    const after = await agent(s.testKey, made.body.id);
    expect(after.body.activity.actions_30d).toBe(1);
    expect(after.body.activity.first_action).toMatchObject({ id: first.body.id, agent: made.body.id, type: "refund" });

    const events = (await s.db.query("SELECT payload FROM record_events WHERE type = 'agent.connected' AND subject = $1", [made.body.id])).rows;
    expect(events).toHaveLength(1);
  });

  it("refuses the same id twice, and unknown vendors or action types", async () => {
    expect((await connect(s.testKey, { id: "agt_twice", name: "Twice", vendor: "sierra" })).status).toBe(201);
    const again = await connect(s.testKey, { id: "agt_twice", name: "Twice", vendor: "sierra" });
    expect(again.status).toBe(409);
    expect(again.body.error.code).toBe("agent_exists");
    expect((await connect(s.testKey, { name: "X", vendor: "nobody" })).status).toBe(400);
    expect((await connect(s.testKey, { name: "X", vendor: "sierra", limits: { teleport: 5 } })).status).toBe(400);
  });

  it("a key without agents:write cannot", async () => {
    const reader = await createApiKey(s.db, s.workspace, "test", "Reader", ["records:read"]);
    expect((await connect(reader.key, { name: "Nope", vendor: "ada" })).status).toBe(403);
  });

  it("a signed-in member cannot; an admin can, up to their own authority, and owns what they connect", async () => {
    const member = await createSession(s.db, s.workspace, "usr_maya", "test");
    expect((await connect(member.token, { name: "Nope", vendor: "ada" })).status).toBe(403);

    await addPerson(s.db, s.workspace, { id: "usr_ops", name: "Ops Admin", email: "ops@fieldstone.test", role: "admin", authority: { refund: 50000 } });
    const admin = await createSession(s.db, s.workspace, "usr_ops", "test");
    const tooMuch = await connect(admin.token, { name: "Big", vendor: "ada", limits: { refund: 90000 } });
    expect(tooMuch.status).toBe(403);
    const ok = await connect(admin.token, { name: "Small", vendor: "ada", limits: { refund: 40000 } });
    expect(ok.status).toBe(201);
    expect(ok.body.owner).toBe("usr_ops");

    await setRole(s.db, s.workspace, "usr_ops", "member");
    expect((await connect(admin.token, { name: "After", vendor: "ada" })).status).toBe(403);
  });

  it("another workspace's agent and a test agent's activity stay apart", async () => {
    const made = await connect(s.testKey, { name: "Mine", vendor: "zendesk" });
    const other = await createWorkspace(s.db, "Elsewhere");
    const theirs = await createApiKey(s.db, other, "test", "Theirs");
    expect((await agent(theirs.key, made.body.id)).status).toBe(404);
    expect((await agent(s.liveKey, made.body.id)).body.activity.actions_30d).toBe(0);
  });
});
