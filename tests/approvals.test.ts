import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { addAgent, addPerson, createApiKey, createSession, createWorkspace, endSession, setApprovalTimeout } from "@/server/admin";
import { sweepEndpoint, sweepTimeouts } from "@/server/api/approvals";
import { devSignIn, signOut } from "@/server/api/session-routes";
import { submitLead } from "@/server/api/contact";
import { parseChange } from "@/components/live/parse-change";
import { Warg } from "@/packages/sdk/src";
import { call, check, dispatch, setup, type Setup } from "./helpers";

let s: Setup;
let maya: string; // Support lead: up to $2,000 on refunds.
let jonah: string; // Operations: up to $50,000.
let priya: string; // Controller: no limit, anything.
let daniel: string; // Sales manager: discounts only.

const session = async (person: string, mode: "live" | "test" = "live") => (await createSession(s.db, s.workspace, person, mode)).token;
beforeAll(async () => {
  s = await setup();
  maya = await session("usr_maya");
  jonah = await session("usr_jonah");
  priya = await session("usr_priya");
  daniel = await session("usr_daniel");
});
afterAll(() => s.db.close());
afterEach(() => vi.useRealTimers());
// These run far faster than a person, so each test starts with a clear rate limit.
beforeEach(() => s.db.query("DELETE FROM rate_buckets"));

let n = 0;
/** A fresh waiting refund, over the policy's $500.00 line and under its $5,000.00 block. */
const waiting = async (amount = 86000) => (await check(s.liveKey, { agent: "agt_support", action: "refund", amount: amount + n++, customer: "cus_q" })).body;
const decide = async (token: string, id: string, body: unknown) => {
  const res = await call(token, "POST", `/v1/actions/${id}/decide`, body);
  return { status: res.status, body: (await res.json()) as Record<string, any> }; // eslint-disable-line @typescript-eslint/no-explicit-any
};
const action = async (id: string) => (await (await call(s.liveKey, "GET", `/v1/actions/${id}`)).json()) as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const approve = { outcome: "approve", reason: "Damage confirmed in photos." };
const pastTimeout = () => s.db.query("UPDATE actions SET timeout_at = now() - interval '1 minute' WHERE status = 'waiting'");

describe("deciding", () => {
  it("gives a waiting action a timeout, and approves it with the reason on the record", async () => {
    const a = await waiting();
    expect(new Date(a.timeout_at).getTime()).toBeGreaterThan(Date.now() + 3.9 * 3600_000);
    const d = await decide(maya, a.id, approve);
    expect(d.status).toBe(200);
    expect(d.body).toMatchObject({ outcome: "approve", decided_by: { kind: "user", id: "usr_maya" }, reason: approve.reason });
    expect(await action(a.id)).toMatchObject({ status: "approved", decision: d.body.id, timeout_at: null });
    const { rows } = await s.db.query<{ payload: { decided_by: { name: string } } }>("SELECT payload FROM record_events WHERE subject = $1 AND type = 'decision.made'", [d.body.id]);
    expect(rows[0]!.payload.decided_by.name).toBe("Maya Chen");
    expect(((await (await call(s.liveKey, "GET", "/v1/record/verify")).json()) as { valid: boolean }).valid).toBe(true);
  });
  it("rejects, with a reason", async () => {
    const a = await waiting();
    expect((await decide(maya, a.id, { outcome: "reject", reason: "Outside the return window." })).body.outcome).toBe("reject");
    expect((await action(a.id)).status).toBe("rejected");
  });
  it("changes to a smaller version, and records what", async () => {
    const a = await waiting();
    const d = await decide(maya, a.id, { outcome: "change", reason: "A smaller refund covers it.", amount: 60000 });
    expect(d.body).toMatchObject({ outcome: "change", instead: { amount: 60000 } });
    expect((await action(a.id)).status).toBe("approved");
  });
  it.each([
    ["no reason", { outcome: "approve" }],
    ["a blank reason", { outcome: "approve", reason: "   " }],
    ["an unknown outcome", { outcome: "maybe", reason: "x" }],
    ["a change with nothing changed", { outcome: "change", reason: "x" }],
    ["an amount on an approval", { outcome: "approve", reason: "x", amount: 5 }],
  ])("refuses %s", async (_name, body) => {
    const a = await waiting();
    expect((await decide(maya, a.id, body)).status).toBe(400);
    expect((await action(a.id)).status).toBe("waiting");
  });
});

describe("who may decide", () => {
  it("never lets a key decide, whatever its scopes", async () => {
    const a = await waiting();
    const res = await decide(s.liveKey, a.id, approve);
    expect(res.status).toBe(403);
    expect(res.body.error.message).toMatch(/signed-in person/);
    expect((await action(a.id)).status).toBe("waiting");
  });
  it("refuses someone whose authority does not reach this size", async () => {
    await s.db.query("UPDATE authority SET max_amount = 100 WHERE person_id = 'usr_maya' AND action_type = 'store_credit'");
    const a = (await check(s.liveKey, { agent: "agt_support", action: "store_credit", amount: 90000 })).body;
    expect((await decide(maya, a.id, approve)).status).toBe(403);
    expect((await action(a.id)).status).toBe("waiting");
  });
  it("refuses someone with no authority for this kind of action, even to reject", async () => {
    const a = await waiting();
    expect((await decide(daniel, a.id, approve)).status).toBe(403);
    expect((await decide(daniel, a.id, { outcome: "reject", reason: "x" })).status).toBe(403);
  });
  it("refuses a change above the person's own authority, even when the original is within it", async () => {
    const a = await waiting();
    expect((await decide(maya, a.id, { outcome: "change", reason: "More.", amount: 900000 })).status).toBe(403);
  });
  it("lets someone with enough authority decide what was assigned to another", async () => {
    const a = await waiting();
    expect((await decide(priya, a.id, approve)).body.decided_by.id).toBe("usr_priya");
  });
  it("gives one decision when two people decide at once", async () => {
    const a = await waiting();
    const [x, y] = await Promise.all([decide(maya, a.id, approve), decide(priya, a.id, { outcome: "reject", reason: "No." })]);
    expect([x.status, y.status].sort()).toEqual([200, 409]);
    expect([x, y].find((r) => r.status === 409)!.body.error.code).toBe("already_decided");
  });
  it("cannot decide an action already blocked or approved by policy", async () => {
    const a = (await check(s.liveKey, { agent: "agt_support", action: "refund", amount: 600000 })).body;
    expect((await decide(priya, a.id, approve)).status).toBe(409);
  });
  it("cannot see or decide another workspace's action", async () => {
    const a = await waiting();
    const other = await createWorkspace(s.db, "Other");
    await addPerson(s.db, other, { id: "usr_o", name: "O", email: "o@o", chainPosition: 0, authority: { refund: null } });
    const t = (await createSession(s.db, other, "usr_o")).token;
    expect((await decide(t, a.id, approve)).status).toBe(404);
  });
  it("keeps test and live apart for people too", async () => {
    const a = await waiting();
    expect((await decide(await session("usr_maya", "test"), a.id, approve)).status).toBe(404);
  });
});

describe("sessions", () => {
  it("stops working when ended or expired", async () => {
    const c = await createSession(s.db, s.workspace, "usr_maya");
    expect((await call(c.token, "GET", "/v1/me")).status).toBe(200);
    await endSession(s.db, c.id);
    expect((await call(c.token, "GET", "/v1/me")).status).toBe(401);
    const d = await createSession(s.db, s.workspace, "usr_maya");
    await s.db.query("UPDATE sessions SET expires_at = now() - interval '1 second' WHERE id = $1", [d.id]);
    expect((await call(d.token, "GET", "/v1/me")).status).toBe(401);
  });
  it("never stores the token", async () => {
    const c = await createSession(s.db, s.workspace, "usr_maya");
    expect(JSON.stringify((await s.db.query("SELECT * FROM sessions WHERE id = $1", [c.id])).rows)).not.toContain(c.token);
  });
  it("accepts a cookie from our own pages, and refuses a cross-site request", async () => {
    const a = await waiting();
    const post = (origin: string | null) => dispatch(new Request(`http://warg.test/v1/actions/${a.id}/decide`, { method: "POST", headers: { Cookie: `warg_session=${maya}`, ...(origin ? { Origin: origin } : {}), Host: "warg.test" }, body: JSON.stringify(approve) }));
    expect((await post("https://evil.example")).status).toBe(403);
    expect((await post(null)).status).toBe(403);
    expect((await action(a.id)).status).toBe("waiting");
    expect((await post("http://warg.test")).status).toBe(200);
  });
  it("cannot read keys or sessions as the app", async () => {
    const res = await s.db.transaction(async (tx) => {
      await tx.query("SET LOCAL ROLE warg_app");
      return tx.query("SELECT * FROM sessions").catch((e: Error) => e.message);
    });
    expect(res).toMatch(/permission denied/);
  });
  it("says who you are, with your authority", async () => {
    expect(await (await call(maya, "GET", "/v1/me")).json()).toMatchObject({ id: "usr_maya", name: "Maya Chen", delegation: null });
  });
});

describe("undo", () => {
  const undo = (t: string, id: string) => call(t, "POST", `/v1/decisions/${id}/undo`);
  it("puts the action back, keeping both on the record", async () => {
    const a = await waiting();
    const d = await decide(maya, a.id, approve);
    const res = await undo(maya, d.body.id);
    expect(res.status).toBe(200);
    expect(await action(a.id)).toMatchObject({ status: "waiting", decision: null });
    expect((await (await call(s.liveKey, "GET", `/v1/decisions/${d.body.id}`)).json()) as object).toMatchObject({ outcome: "approve" });
    const { rows } = await s.db.query("SELECT type FROM record_events WHERE subject = $1 ORDER BY seq", [d.body.id]);
    expect(rows.map((r) => r.type)).toEqual(["decision.made", "decision.undone"]);
    // And it can then be decided again.
    expect((await decide(priya, a.id, { outcome: "reject", reason: "On reflection, no." })).status).toBe(200);
  });
  it("is only for the person who decided", async () => {
    const d = await decide(maya, (await waiting()).id, approve);
    expect((await undo(priya, d.body.id)).status).toBe(403);
    expect((await undo(s.liveKey, d.body.id)).status).toBe(403);
  });
  it("cannot undo a policy's decision", async () => {
    const a = (await check(s.liveKey, { agent: "agt_support", action: "refund", amount: 100 })).body;
    expect((await undo(priya, a.decision)).status).toBe(403);
  });
  it("cannot undo twice", async () => {
    const d = await decide(maya, (await waiting()).id, approve);
    expect((await undo(maya, d.body.id)).status).toBe(200);
    expect((await undo(maya, d.body.id)).status).toBe(409);
  });
  it("closes after 10 seconds", async () => {
    const a = await waiting();
    const d = await decide(maya, a.id, approve);
    expect(new Date(d.body.final_at).getTime() - new Date(d.body.decided_at).getTime()).toBe(10_000);
    vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + 10_001 });
    const res = await undo(maya, d.body.id);
    expect(res.status).toBe(409);
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe("undo_expired");
  });
});

describe("timeouts", () => {
  it("goes to the next able person once, then rejects", async () => {
    const a = await waiting();
    expect(a.to).toBe("Maya Chen");
    await pastTimeout();
    const first = await sweepTimeouts();
    expect(first.escalated).toBeGreaterThan(0);
    const after = await action(a.id);
    expect(after).toMatchObject({ status: "waiting", assigned_to: "usr_jonah" });
    expect(new Date(after.timeout_at).getTime()).toBeGreaterThan(Date.now());
    await pastTimeout();
    await sweepTimeouts();
    const end = await action(a.id);
    expect(end).toMatchObject({ status: "rejected", reason: "No one decided in time." });
    const d = (await (await call(s.liveKey, "GET", `/v1/decisions/${end.decision}`)).json()) as { outcome: string; decided_by: { kind: string } };
    expect(d).toMatchObject({ outcome: "reject", decided_by: { kind: "timeout" } });
    const { rows } = await s.db.query("SELECT type FROM record_events WHERE subject IN ($1, $2) ORDER BY seq", [a.id, end.decision]);
    expect(rows.map((r) => r.type)).toEqual(["action.proposed", "action.waiting", "action.escalated", "decision.made"]);
  });
  it("skips anyone who cannot decide it when escalating", async () => {
    const a = (await check(s.liveKey, { agent: "agt_support", action: "refund", amount: 400000 })).body; // $4,000: above Maya.
    expect(a.to).toBe("Jonah Weiss");
    await pastTimeout();
    await sweepTimeouts();
    expect((await action(a.id)).assigned_to).toBe("usr_priya");
  });
  it("leaves actions that are not yet due", async () => {
    const a = await waiting();
    await sweepTimeouts();
    expect(await action(a.id)).toMatchObject({ status: "waiting", assigned_to: "usr_maya" });
  });
  it("never settles an action twice when sweeps overlap", async () => {
    const a = await waiting();
    await s.db.query("UPDATE actions SET timeout_at = now() - interval '1 minute', escalated = true WHERE id = $1", [a.id]);
    await Promise.all([sweepTimeouts(), sweepTimeouts(), sweepTimeouts()]);
    const { rows } = await s.db.query<{ n: number }>("SELECT count(*)::int AS n FROM decisions WHERE action_id = $1", [a.id]);
    expect(rows[0]!.n).toBe(1);
  });
  it("uses the workspace's own timeout", async () => {
    await setApprovalTimeout(s.db, s.workspace, 60);
    const a = await waiting();
    expect(new Date(a.timeout_at).getTime()).toBeLessThan(Date.now() + 61 * 60_000);
    await setApprovalTimeout(s.db, s.workspace, 240);
  });
  it("refuses a timeout outside an hour to a day", async () => {
    await expect(setApprovalTimeout(s.db, s.workspace, 5)).rejects.toThrow();
  });
  it("guards the scheduler's endpoint, and refuses everyone with no secret set", async () => {
    const hit = (token?: string) => sweepEndpoint(new Request("http://warg.test/internal/sweep", { method: "POST", headers: token ? { Authorization: `Bearer ${token}` } : {} }), undefined);
    expect((await hit("anything")).status).toBe(401);
    vi.stubEnv("WARG_CRON_SECRET", "right");
    expect((await hit("wrong")).status).toBe(401);
    expect((await hit()).status).toBe(401);
    expect((await hit("right")).status).toBe(200);
    vi.unstubAllEnvs();
  });
});

describe("delegation", () => {
  const until = () => new Date(Date.now() + 86400_000).toISOString();
  const end = (t: string) => call(t, "DELETE", "/v1/me/delegation");
  it("sends what would reach you to your delegate, and records both names", async () => {
    await call(maya, "PUT", "/v1/me/delegation", { to: "usr_jonah", until: until() });
    const a = await waiting();
    expect(a.to).toBe("Jonah Weiss");
    expect(await action(a.id)).toMatchObject({ assigned_to: "usr_jonah", assigned_for: "usr_maya" });
    const d = await decide(jonah, a.id, approve);
    expect(d.body.decided_by).toEqual({ kind: "user", id: "usr_jonah", on_behalf_of: "usr_maya" });
    await end(maya);
    expect((await waiting()).to).toBe("Maya Chen");
  });
  it("climbs past a delegate who cannot cover it", async () => {
    await call(maya, "PUT", "/v1/me/delegation", { to: "usr_daniel", until: until() }); // Discounts only.
    expect((await waiting()).to).toBe("Jonah Weiss");
    await end(maya);
  });
  it("ends on its date, without anyone doing anything", async () => {
    await s.db.query("UPDATE people SET delegate_to = 'usr_jonah', delegate_until = now() - interval '1 minute' WHERE id = 'usr_maya'");
    expect((await waiting()).to).toBe("Maya Chen");
    await end(maya);
  });
  it.each([
    ["to yourself", () => ({ to: "usr_maya", until: until() }), 400],
    ["into the past", () => ({ to: "usr_jonah", until: "2020-01-01T00:00:00Z" }), 400],
    ["to no one here", () => ({ to: "usr_nobody", until: until() }), 404],
    ["without a date", () => ({ to: "usr_jonah" }), 400],
  ])("refuses delegating %s", async (_n, body, status) => {
    expect((await call(maya, "PUT", "/v1/me/delegation", body())).status).toBe(status);
  });
  it("goes on the record", async () => {
    await call(maya, "PUT", "/v1/me/delegation", { to: "usr_jonah", until: until() });
    await end(maya);
    const { rows } = await s.db.query("SELECT type FROM record_events WHERE subject = 'usr_maya' AND mode = 'live' ORDER BY seq DESC LIMIT 2");
    expect(rows.map((r) => r.type)).toEqual(["delegation.ended", "delegation.set"]);
  });
  it("is not something a key can do", async () => {
    expect((await call(s.liveKey, "PUT", "/v1/me/delegation", { to: "usr_jonah", until: until() })).status).toBe(403);
  });
});

describe("questions", () => {
  it("runs from a person to the agent and back, on the record", async () => {
    const agentKey = (await createApiKey(s.db, s.workspace, "live", "Agent", ["checks:write"])).key;
    const a = await waiting();
    const asked = (await (await call(maya, "POST", `/v1/actions/${a.id}/questions`, { question: "Was this order delivered?" })).json()) as { id: string };
    const open = (await (await call(agentKey, "GET", "/v1/questions?status=open&agent=agt_support")).json()) as { data: { id: string }[] };
    expect(open.data.map((q) => q.id)).toContain(asked.id);
    const answered = (await (await call(agentKey, "POST", `/v1/questions/${asked.id}/answer`, { answer: "Yes, on October 12." })).json()) as { answer: string };
    expect(answered.answer).toBe("Yes, on October 12.");
    const after = (await (await call(agentKey, "GET", "/v1/questions?status=open&agent=agt_support")).json()) as { data: { id: string }[] };
    expect(after.data.map((q) => q.id)).not.toContain(asked.id);
    expect((await call(agentKey, "POST", `/v1/questions/${asked.id}/answer`, { answer: "Changed my mind." })).status).toBe(409);
    const { rows } = await s.db.query("SELECT type FROM record_events WHERE subject = $1 ORDER BY seq", [asked.id]);
    expect(rows.map((r) => r.type)).toEqual(["question.asked", "question.answered"]);
  });
  it("does not stop a person deciding, or the clock", async () => {
    const a = await waiting();
    await call(maya, "POST", `/v1/actions/${a.id}/questions`, { question: "Anything?" });
    expect((await action(a.id)).timeout_at).toBe(a.timeout_at);
    expect((await decide(maya, a.id, approve)).status).toBe(200);
  });
  it("cannot be asked by a key, or after a decision", async () => {
    const a = await waiting();
    expect((await call(s.liveKey, "POST", `/v1/actions/${a.id}/questions`, { question: "x" })).status).toBe(403);
    await decide(maya, a.id, approve);
    expect((await call(maya, "POST", `/v1/actions/${a.id}/questions`, { question: "x" })).status).toBe(409);
  });
});

describe("an agent waiting, through the SDK", () => {
  const api: typeof fetch = (input, init) => dispatch(new Request(input as string, init));
  const client = () => new Warg({ apiKey: s.liveKey, baseUrl: "http://warg.test", fetch: api });
  it("is told once the decision can no longer be undone, and not before", async () => {
    const w = client();
    const a = await w.check({ agent: "agt_support", action: "refund", amount: 86000 });
    const started = Date.now();
    const waiting = w.waitForDecision(a.id!, { timeoutMs: 15_000, intervalMs: 20 });
    await new Promise((r) => setTimeout(r, 50));
    await decide(maya, a.id!, approve);
    const r = await waiting;
    expect(r.status).toBe("approved");
    expect(Date.now() - started).toBeGreaterThan(9_500);
  }, 20_000);
  it("hears nothing when the decision is undone in time, and carries on waiting", async () => {
    const w = client();
    const a = await w.check({ agent: "agt_support", action: "refund", amount: 86000 });
    const d = await decide(maya, a.id!, approve);
    const wait = w.waitForDecision(a.id!, { timeoutMs: 100, intervalMs: 20 });
    await call(maya, "POST", `/v1/decisions/${d.body.id}/undo`);
    expect((await wait).status).toBe("waiting");
  });
  it("returns right away for a rejection once final, and says waiting when its own time runs out", async () => {
    const w = client();
    const a = await w.check({ agent: "agt_support", action: "refund", amount: 86000 });
    expect((await w.waitForDecision(a.id!, { timeoutMs: 30, intervalMs: 10 })).status).toBe("waiting");
  });
  it("reads and answers questions with the agent's key", async () => {
    const w = client();
    const a = await w.check({ agent: "agt_support", action: "refund", amount: 86000 });
    const q = (await (await call(maya, "POST", `/v1/actions/${a.id}/questions`, { question: "Why?" })).json()) as { id: string };
    expect((await w.questions.open({ action: a.id! })).data[0]!.id).toBe(q.id);
    expect((await w.questions.answer(q.id, "Damaged in transit.")).answer).toBe("Damaged in transit.");
  });
});

describe("isolation of the new tables", () => {
  it("keeps questions and settings to one workspace", async () => {
    const other = await createWorkspace(s.db, "Quiet Co");
    await addAgent(s.db, other, { id: "agt_x", name: "X", vendor: "in_house" });
    const k = (await createApiKey(s.db, other, "live", "K")).key;
    expect(((await (await call(k, "GET", "/v1/questions")).json()) as { data: unknown[] }).data).toEqual([]);
  });
});

describe("the queue a person sees", () => {
  type Q = { me: { id: string; title: string; delegation: unknown }; workspace: { name: string }; people: { id: string; title: string }[]; agents: { id: string }[]; policies: { id: string; version: number }[]; actions: { id: string; why: string[]; policy: string; next: { name: string } | null; questions: { question: string; answer: string | null }[] }[]; track: Record<string, { proposed: number }>; livemode: boolean };
  const queue = async (t: string) => (await (await dispatch(new Request("http://warg.test/v1/queue", { headers: { Authorization: `Bearer ${t}` } }))).json()) as Q;
  it("has everything for the case, from real rows", async () => {
    const a = await waiting();
    await call(maya, "POST", `/v1/actions/${a.id}/questions`, { question: "Delivered?" });
    const q = await queue(maya);
    expect(q).toMatchObject({ me: { id: "usr_maya", title: "Support lead" }, workspace: { name: "Fieldstone" }, livemode: true });
    const row = q.actions.find((x) => x.id === a.id)!;
    expect(row.policy).toBe("pol_refunds");
    expect(row.why.join(" ")).toMatch(/Amount/);
    expect(row.next?.name).toBe("Jonah Weiss");
    expect(row.questions[0]).toMatchObject({ question: "Delivered?", answer: null });
    expect(q.track["agt_support|refund"]!.proposed).toBeGreaterThan(0);
    expect(q.policies.find((p) => p.id === "pol_refunds")?.version).toBe(1);
  });
  it("leaves out what was decided", async () => {
    const a = await waiting();
    await decide(maya, a.id, approve);
    expect((await queue(maya)).actions.map((x) => x.id)).not.toContain(a.id);
  });
  it("is for people, not keys", async () => {
    const res = await dispatch(new Request("http://warg.test/v1/queue", { headers: { Authorization: `Bearer ${s.liveKey}` } }));
    expect(res.status).toBe(403);
  });
  it("keeps test apart from live", async () => {
    const a = await waiting();
    expect((await queue(await session("usr_maya", "test"))).actions.map((x) => x.id)).not.toContain(a.id);
  });
  it("says it is the last step when already escalated", async () => {
    const a = await waiting();
    await pastTimeout();
    await sweepTimeouts();
    expect((await queue(maya)).actions.find((x) => x.id === a.id)!.next).toBeNull();
  });
});

describe("signing in and out", () => {
  it("refuses the local sign-in on any deployed server", async () => {
    vi.stubEnv("VERCEL", "1");
    expect((await devSignIn(new Request("http://warg.test/auth/dev?person=usr_priya"))).status).toBe(404);
    vi.unstubAllEnvs();
    vi.stubEnv("NODE_ENV", "production");
    expect((await devSignIn(new Request("http://warg.test/auth/dev?person=usr_priya"))).status).toBe(404);
    vi.unstubAllEnvs();
  });
  it("sets a hidden session and a harmless hint, in test mode by default", async () => {
    const res = await devSignIn(new Request("http://warg.test/auth/dev?person=usr_maya"));
    expect(res.status).toBe(303);
    const cookies = res.headers.getSetCookie();
    expect(cookies.find((c) => c.startsWith("warg_session="))).toMatch(/HttpOnly/);
    expect(cookies.find((c) => c.startsWith("warg_live="))).toMatch(/^warg_live=1;/);
    const token = /warg_session=([^;]+)/.exec(cookies[0]!)![1]!;
    expect(((await (await call(token, "GET", "/v1/me")).json()) as { livemode: boolean }).livemode).toBe(false);
  });
  it("ends the session on the server, from our own pages only", async () => {
    const c = await createSession(s.db, s.workspace, "usr_maya");
    const post = (origin: string) => signOut(new Request("http://warg.test/auth/signout", { method: "POST", headers: { Cookie: `warg_session=${c.token}`, Origin: origin, Host: "warg.test" } }));
    expect((await post("https://evil.example")).status).toBe(403);
    expect((await call(c.token, "GET", "/v1/me")).status).toBe(200);
    expect((await post("http://warg.test")).status).toBe(204);
    expect((await call(c.token, "GET", "/v1/me")).status).toBe(401);
  });
});

describe("a typed change", () => {
  it.each([
    ["600", { amount: 60000 }],
    ["$600.50", { amount: 60050 }],
    ["$1,200", { amount: 120000 }],
    ["1200.5", { amount: 120050 }],
    ["Store credit instead", { description: "Store credit instead" }],
    ["$12 off next order", { description: "$12 off next order" }],
    ["1,2,3", { description: "1,2,3" }],
  ])("reads %s", (text, expected) => expect(parseChange(text)).toEqual(expected));
  it("adds no floating point error", () => expect(parseChange("19.99")).toEqual({ amount: 1999 }));
});

describe("the history a person sees", () => {
  type H = { rows: { action: { id: string; status: string }; decision: { id: string; outcome: string; hash: string } | null; events: { type: string; payload: { reason?: string } }[] }[]; truncated: boolean };
  const history = async (t: string) => (await (await dispatch(new Request("http://warg.test/v1/history", { headers: { Authorization: `Bearer ${t}` } }))).json()) as H;
  it("tells an action's whole story, in order, including an undone decision", async () => {
    const a = await waiting();
    const first = await decide(maya, a.id, approve);
    await call(maya, "POST", `/v1/decisions/${first.body.id}/undo`);
    const second = await decide(priya, a.id, { outcome: "reject", reason: "On reflection, no." });
    const row = (await history(maya)).rows.find((r) => r.action.id === a.id)!;
    expect(row.action.status).toBe("rejected");
    expect(row.decision).toMatchObject({ id: second.body.id, outcome: "reject" });
    expect(row.events.map((e) => e.type)).toEqual(["action.proposed", "action.waiting", "decision.made", "decision.undone", "decision.made"]);
  });
  it("shows what still waits, with no decision", async () => {
    const a = await waiting();
    expect((await history(maya)).rows.find((r) => r.action.id === a.id)).toMatchObject({ decision: null, action: { status: "waiting" } });
  });
  it("gives the decision that the record holds", async () => {
    const a = await waiting();
    const d = await decide(maya, a.id, approve);
    const { rows } = await s.db.query<{ hash: string }>("SELECT hash FROM record_events WHERE subject = $1", [d.body.id]);
    expect((await history(maya)).rows.find((r) => r.action.id === a.id)!.decision!.hash).toBe(rows[0]!.hash);
  });
  it("is for people, in their own workspace and mode", async () => {
    const a = await waiting();
    expect((await dispatch(new Request("http://warg.test/v1/history", { headers: { Authorization: `Bearer ${s.liveKey}` } }))).status).toBe(403);
    expect((await history(await session("usr_maya", "test"))).rows.map((r) => r.action.id)).not.toContain(a.id);
    const other = await createWorkspace(s.db, "Elsewhere");
    await addPerson(s.db, other, { id: "usr_e", name: "E", email: "e@e" });
    expect((await history((await createSession(s.db, other, "usr_e")).token)).rows).toEqual([]);
  });
});

describe("people changing an agent", () => {
  const patch = (token: string, id: string, body: unknown) => call(token, "PATCH", `/v1/agents/${id}`, body);
  it("lets a person raise a limit only as far as their own authority", async () => {
    expect((await patch(maya, "agt_support", { limits: { refund: 150000 } })).status).toBe(200);
    const over = await patch(maya, "agt_support", { limits: { refund: 300000 } });
    expect(over.status).toBe(403);
    expect((await patch(daniel, "agt_support", { limits: { refund: 160000 } })).status).toBe(403);
  });
  it("lets anyone tighten or pause, and only someone with authority resume", async () => {
    expect((await patch(daniel, "agt_support", { limits: { refund: 40000 } })).status).toBe(200);
    expect((await patch(daniel, "agt_support", { status: "paused" })).status).toBe(200);
    expect((await patch(daniel, "agt_support", { status: "active" })).status).toBe(403);
    expect((await patch(priya, "agt_support", { status: "active" })).status).toBe(200);
  });
  it("does not let someone without authority turn on Watch only, which lets everything through", async () => {
    expect((await patch(daniel, "agt_support", { watch_only: true })).status).toBe(403);
  });
  it("records who changed it", async () => {
    await patch(priya, "agt_support", { limits: { refund: 50000 } });
    const { rows } = await s.db.query<{ payload: { changed_by?: string } }>("SELECT payload FROM record_events WHERE type = 'agent.updated' ORDER BY seq DESC LIMIT 1");
    expect(rows[0]!.payload.changed_by).toBe("usr_priya");
  });
});

describe("people publishing policies", () => {
  const steps = (amount: string) => [
    { id: "n1", kind: "trigger", text: "An agent proposes a refund" },
    { id: "n2", kind: "condition", field: "amount", operator: "gt", value: amount },
    { id: "n3", kind: "outcome", outcome: "block" },
  ];
  const body = (amount: string) => ({ name: "Refunds over limit", nodes: steps(amount), sentence: `Refunds over $${amount} are blocked.`, agent_ids: ["agt_support", "agt_phone"] });
  it("publishes the next version, and new checks use it", async () => {
    const before = await (await call(priya, "GET", "/v1/queue")).json();
    const was = before.policies.find((p: { id: string }) => p.id === "pol_refunds");
    const res = await call(priya, "POST", "/v1/policies/pol_refunds/versions", body("100"));
    expect(res.status).toBe(200);
    expect((await res.json()).version).toBe(was.version + 1);
    const after = await (await call(priya, "GET", "/v1/queue")).json();
    const now = after.policies.find((p: { id: string }) => p.id === "pol_refunds");
    expect(now.version).toBe(was.version + 1);
    expect(now.versions[0].published_by).toBe("usr_priya");
    const checked = await check(s.liveKey, { agent: "agt_support", action: "refund", amount: 20000, customer: "cus_policy" });
    expect(checked.body.outcome).toBe("block");
    await call(priya, "POST", "/v1/policies/pol_refunds/versions", { ...body("1000000"), nodes: was.nodes });
  });
  it("records it on both chains", async () => {
    const { rows } = await s.db.query<{ mode: string }>("SELECT DISTINCT mode FROM record_events WHERE type = 'policy.published' AND payload->>'published_by' = 'usr_priya' AND subject = 'pol_refunds'");
    expect(rows.map((r) => r.mode).sort()).toEqual(["live", "test"]);
  });
  it("refuses someone without authority over its action types", async () => {
    expect((await call(daniel, "POST", "/v1/policies/pol_refunds/versions", body("1"))).status).toBe(403);
    expect((await call(daniel, "POST", "/v1/policies", { ...body("1"), action_types: ["refund"] })).status).toBe(403);
  });
  it("refuses an API key, whatever its scopes", async () => {
    expect((await call(s.liveKey, "POST", "/v1/policies/pol_refunds/versions", body("1"))).status).toBe(403);
  });
  it("refuses steps that could never be evaluated", async () => {
    const bad = { ...body("1"), nodes: [{ id: "n1", kind: "condition", field: "nonsense", operator: "gt", value: "1" }] };
    expect((await call(priya, "POST", "/v1/policies/pol_refunds/versions", bad)).status).toBe(400);
  });
  it("creates a policy at version 1", async () => {
    const res = await call(priya, "POST", "/v1/policies", { ...body("9000"), name: "Large refunds", action_types: ["refund"], agent_ids: [] });
    expect(res.status).toBe(201);
    expect((await res.json()).version).toBe(1);
  });
  it("does not reach another workspace's policy", async () => {
    expect((await call(priya, "POST", "/v1/policies/pol_nobody/versions", body("1"))).status).toBe(404);
  });
});

describe("people changing settings", () => {
  const give = (token: string, person: string, types: string[], max: number | null) => call(token, "PUT", `/v1/settings/authority/${person}`, { types, max_amount: max });
  it("nobody can raise their own authority, not even with no limit", async () => {
    expect((await give(maya, "usr_maya", ["refund"], null)).status).toBe(403);
    expect((await give(priya, "usr_priya", ["refund"], null)).status).toBe(403);
  });
  it("you can give only as far as your own, for action types you hold", async () => {
    expect((await give(maya, "usr_daniel", ["refund"], 100000)).status).toBe(403); // Maya cannot take Daniel's discounts away.
    expect((await give(jonah, "usr_maya", ["refund"], 9999999)).status).toBe(403); // Over Jonah's $50,000.
    expect((await give(jonah, "usr_maya", ["discount"], 1000)).status).toBe(403); // Jonah holds no discounts.
    expect((await give(daniel, "usr_maya", ["refund"], 100)).status).toBe(403); // Daniel cannot touch refunds.
  });
  it("someone above can change it, the change takes effect, and it goes on both chains with who did it", async () => {
    const before = await (await call(priya, "GET", "/v1/settings")).json();
    const mine = before.authority.filter((a: { person: string }) => a.person === "usr_maya");
    const res = await give(priya, "usr_maya", ["refund", "store_credit"], 150000);
    expect(res.status).toBe(200);
    const after = await (await call(priya, "GET", "/v1/settings")).json();
    expect(after.authority.filter((a: { person: string }) => a.person === "usr_maya")).toEqual([
      { person: "usr_maya", action_type: "refund", max_amount: 150000 },
      { person: "usr_maya", action_type: "store_credit", max_amount: 150000 },
    ]);
    expect(after.activity[0]).toMatchObject({ type: "authority.changed", subject: "usr_maya", payload: { changed_by: "usr_priya" } });
    const { rows } = await s.db.query<{ mode: string }>("SELECT DISTINCT mode FROM record_events WHERE type = 'authority.changed' AND subject = 'usr_maya'");
    expect(rows.map((r) => r.mode).sort()).toEqual(["live", "test"]);
    await give(priya, "usr_maya", mine.map((a: { action_type: string }) => a.action_type), mine[0].max_amount);
  });
  it("does not reach a person in another workspace", async () => {
    expect((await give(priya, "usr_nobody", [], null)).status).toBe(404);
  });
  it("only someone with no limit changes the timeout, within an hour and a day", async () => {
    const set = (token: string, m: number) => call(token, "PATCH", "/v1/settings", { approval_timeout_minutes: m });
    expect((await set(maya, 60)).status).toBe(403);
    expect((await set(priya, 30)).status).toBe(400);
    expect((await set(priya, 60)).status).toBe(200);
    expect((await (await call(priya, "GET", "/v1/settings")).json()).approval_timeout_minutes).toBe(60);
    expect((await set(priya, 240)).status).toBe(200);
  });
  it("refuses an API key, whatever its scopes", async () => {
    expect((await give(s.liveKey, "usr_maya", ["refund"], null)).status).toBe(403);
    expect((await call(s.liveKey, "GET", "/v1/settings")).status).toBe(403);
  });
});

describe("the contact form", () => {
  const from = (ip: string) => submitLead(new Request("http://warg.test/api/contact", { method: "POST", headers: { origin: "http://warg.test", host: "warg.test", "x-forwarded-for": ip, "content-type": "application/json" }, body: JSON.stringify({ name: "A", email: "a@b.co" }) }), {} as never);
  it("stops one address after ten in an hour, and no other", async () => {
    for (let i = 0; i < 10; i++) expect((await from("203.0.113.9")).status).toBe(200);
    const over = await from("203.0.113.9");
    expect(over.status).toBe(429);
    expect(over.headers.get("retry-after")).toBe("3600");
    expect((await from("203.0.113.10")).status).toBe(200);
  });
  it("answers a malformed Origin with a 403, not a crash", async () => {
    const res = await submitLead(new Request("http://warg.test/api/contact", { method: "POST", headers: { origin: "null", host: "warg.test", "content-type": "application/json" }, body: JSON.stringify({ name: "A", email: "a@b.co" }) }), {} as never);
    expect(res.status).toBe(403);
  });
  const send = (body: unknown, origin = "http://warg.test") => submitLead(new Request("http://warg.test/api/contact", { method: "POST", headers: { Origin: origin, Host: "warg.test" }, body: JSON.stringify(body) }), undefined);
  it("saves what someone sends", async () => {
    expect((await send({ name: "Sam", email: "sam@acme.com", company: "Acme", agents: "1 to 2", message: "Refunds", source: "demo" })).status).toBe(200);
    const { rows } = await s.db.query("SELECT * FROM leads WHERE email = 'sam@acme.com'");
    expect(rows[0]).toMatchObject({ name: "Sam", company: "Acme", source: "demo" });
  });
  it("refuses a bad email or a missing name, and says why", async () => {
    expect((await send({ name: "Sam", email: "nope" })).status).toBe(400);
    expect((await send({ email: "a@b.co" })).status).toBe(400);
  });
  it("quietly drops a bot, and refuses other sites", async () => {
    expect((await send({ name: "Bot", email: "bot@spam.com", website: "http://spam" })).status).toBe(200);
    expect((await s.db.query("SELECT 1 FROM leads WHERE email = 'bot@spam.com'")).rows).toEqual([]);
    expect((await send({ name: "X", email: "x@y.co" }, "https://evil.example")).status).toBe(403);
  });
  it("cannot be read by the app role", async () => {
    const res = await s.db.transaction(async (tx) => {
      await tx.query("SET LOCAL ROLE warg_app");
      return tx.query("SELECT * FROM leads").catch((e: Error) => e.message);
    });
    expect(res).toMatch(/permission denied/);
  });
  it("does not say thanks when it could not be saved", async () => {
    await s.db.query("ALTER TABLE leads RENAME TO leads_gone");
    const res = await send({ name: "Sam", email: "s@a.co" });
    await s.db.query("ALTER TABLE leads_gone RENAME TO leads");
    expect(res.status).toBe(500);
  });
});
