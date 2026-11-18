import { createApiKey } from "@/server/admin";
import { answerQuestion, askQuestion, decideAction, endDelegation, getMe, listQuestions, setDelegation, undoDecision } from "@/server/api/approvals";
import { createCheck } from "@/server/api/checks";
import { createPolicy, publishVersion } from "@/server/api/policies";
import { createRun, getDataset, getLearned, getMetrics, getRun, listRuns } from "@/server/api/runs";
import { getProxy, mcpDelete, mcpGet, mcpPost, setProxy } from "@/server/api/mcp";
import { captureAction, createTask, decideHold, logTeamWork, getCase, getHold, getTask, importCases, listHolds, listTasks, setAutonomy, setOutcome } from "@/server/api/tasks";
import { getSettings, setAuthority, updateWorkspace, finishSetup } from "@/server/api/settings";
import { getHistory } from "@/server/api/history";
import { getQueue } from "@/server/api/queue";
import { listKeys, revokeKey, rotateKey } from "@/server/api/keys";
import { createAgent, getAction, getAgent, getDecision, listActions, listAgents, listDecisions, listRecordEvents, updateAgent, verifyTheRecord } from "@/server/api/records";
import { migrate, openLocal, setDb, type Db } from "@/server/db/client";
import { seedDemo } from "@/server/seed";

/** A fresh, real Postgres in memory, with the demo company and keys. */
export async function setup() {
  const db = await openLocal();
  await migrate(db);
  setDb(db);
  const workspace = await seedDemo(db);
  const test = await createApiKey(db, workspace, "test", "Test");
  const live = await createApiKey(db, workspace, "live", "Live");
  return { db, workspace, testKey: test.key, liveKey: live.key };
}

const withId = (id: string) => ({ params: Promise.resolve({ id }) });

/** Calls the real handlers, as the routes in app/v1 do, without a server in between. */
export async function dispatch(req: Request): Promise<Response> {
  const path = new URL(req.url).pathname;
  const m = req.method;
  let hit: RegExpExecArray | null;
  if (m === "POST" && path === "/v1/checks") return createCheck(req, undefined);
  if (m === "POST" && (hit = /^\/v1\/actions\/([^/]+)\/decide$/.exec(path))) return decideAction(req, withId(hit[1]!));
  if (m === "POST" && (hit = /^\/v1\/actions\/([^/]+)\/questions$/.exec(path))) return askQuestion(req, withId(hit[1]!));
  if (m === "POST" && (hit = /^\/v1\/decisions\/([^/]+)\/undo$/.exec(path))) return undoDecision(req, withId(hit[1]!));
  if (m === "GET" && path === "/v1/questions") return listQuestions(req, undefined);
  if (m === "POST" && (hit = /^\/v1\/questions\/([^/]+)\/answer$/.exec(path))) return answerQuestion(req, withId(hit[1]!));
  if (m === "GET" && path === "/v1/queue") return getQueue(req, undefined);
  if (m === "GET" && path === "/v1/history") return getHistory(req, undefined);
  if (m === "GET" && path === "/v1/me") return getMe(req, undefined);
  if (m === "PUT" && path === "/v1/me/delegation") return setDelegation(req, undefined);
  if (m === "DELETE" && path === "/v1/me/delegation") return endDelegation(req, undefined);
  if (m === "GET" && path === "/v1/actions") return listActions(req, undefined);
  if (m === "GET" && (hit = /^\/v1\/actions\/([^/]+)$/.exec(path))) return getAction(req, withId(hit[1]!));
  if (m === "GET" && path === "/v1/decisions") return listDecisions(req, undefined);
  if (m === "GET" && (hit = /^\/v1\/decisions\/([^/]+)$/.exec(path))) return getDecision(req, withId(hit[1]!));
  if (m === "POST" && path === "/v1/policies") return createPolicy(req, undefined);
  if (m === "POST" && (hit = /^\/v1\/policies\/([^/]+)\/versions$/.exec(path))) return publishVersion(req, withId(hit[1]!));
  if (m === "GET" && path === "/v1/settings") return getSettings(req, undefined);
  if (m === "PATCH" && path === "/v1/settings") return updateWorkspace(req, undefined);
  if (m === "POST" && path === "/v1/setup") return finishSetup(req, undefined);
  if (m === "PUT" && (hit = /^\/v1\/settings\/authority\/([^/]+)$/.exec(path))) return setAuthority(req, withId(hit[1]!));
  if (m === "GET" && path === "/v1/agents") return listAgents(req, undefined);
  if (m === "POST" && path === "/v1/agents") return createAgent(req, undefined);
  if (m === "GET" && (hit = /^\/v1\/agents\/([^/]+)$/.exec(path))) return getAgent(req, withId(hit[1]!));
  if (m === "PATCH" && (hit = /^\/v1\/agents\/([^/]+)$/.exec(path))) return updateAgent(req, withId(hit[1]!));
  if (m === "GET" && path === "/v1/keys") return listKeys(req, undefined);
  if (m === "POST" && (hit = /^\/v1\/keys\/([^/]+)\/rotate$/.exec(path))) return rotateKey(req, withId(hit[1]!));
  if (m === "POST" && (hit = /^\/v1\/keys\/([^/]+)\/revoke$/.exec(path))) return revokeKey(req, withId(hit[1]!));
  if (m === "GET" && path === "/v1/record/events") return listRecordEvents(req, undefined);
  if (m === "GET" && path === "/v1/record/verify") return verifyTheRecord(req, undefined);
  if (m === "POST" && path === "/v1/tasks") return createTask(req, undefined);
  if (m === "GET" && path === "/v1/tasks") return listTasks(req, undefined);
  if (m === "GET" && (hit = /^\/v1\/tasks\/([^/]+)$/.exec(path))) return getTask(req, withId(hit[1]!));
  if (m === "POST" && (hit = /^\/v1\/tasks\/([^/]+)\/cases$/.exec(path))) return importCases(req, withId(hit[1]!));
  if (m === "GET" && (hit = /^\/v1\/cases\/([^/]+)$/.exec(path))) return getCase(req, withId(hit[1]!));
  if (m === "POST" && (hit = /^\/v1\/cases\/([^/]+)\/actions$/.exec(path))) return captureAction(req, withId(hit[1]!));
  if (m === "POST" && (hit = /^\/v1\/cases\/([^/]+)\/outcome$/.exec(path))) return setOutcome(req, withId(hit[1]!));
  if (m === "POST" && (hit = /^\/v1\/cases\/([^/]+)\/team$/.exec(path))) return logTeamWork(req, withId(hit[1]!));
  if (m === "POST" && (hit = /^\/v1\/tasks\/([^/]+)\/autonomy$/.exec(path))) return setAutonomy(req, withId(hit[1]!));
  if (m === "GET" && (hit = /^\/v1\/tasks\/([^/]+)\/holds$/.exec(path))) return listHolds(req, withId(hit[1]!));
  if (m === "GET" && (hit = /^\/v1\/holds\/([^/]+)$/.exec(path))) return getHold(req, withId(hit[1]!));
  if ((hit = /^\/v1\/mcp\/([^/]+)$/.exec(path))) return (m === "POST" ? mcpPost : m === "DELETE" ? mcpDelete : mcpGet)(req, withId(hit[1]!));
  if (m === "POST" && (hit = /^\/v1\/tasks\/([^/]+)\/mcp$/.exec(path))) return setProxy(req, withId(hit[1]!));
  if (m === "POST" && (hit = /^\/v1\/tasks\/([^/]+)\/runs$/.exec(path))) return createRun(req, withId(hit[1]!));
  if (m === "GET" && path === "/v1/metrics") return getMetrics(req, undefined);
  if (m === "GET" && (hit = /^\/v1\/tasks\/([^/]+)\/runs$/.exec(path))) return listRuns(req, withId(hit[1]!));
  if (m === "GET" && (hit = /^\/v1\/runs\/([^/]+)$/.exec(path))) return getRun(req, withId(hit[1]!));
  if (m === "GET" && (hit = /^\/v1\/tasks\/([^/]+)\/learned$/.exec(path))) return getLearned(req, withId(hit[1]!));
  if (m === "GET" && (hit = /^\/v1\/tasks\/([^/?]+)\/dataset$/.exec(path))) return getDataset(req, withId(hit[1]!));
  if (m === "GET" && (hit = /^\/v1\/tasks\/([^/]+)\/mcp$/.exec(path))) return getProxy(req, withId(hit[1]!));
  if (m === "POST" && (hit = /^\/v1\/holds\/([^/]+)\/decide$/.exec(path))) return decideHold(req, withId(hit[1]!));
  return new Response("no route", { status: 404 });
}

export const call = (key: string | null, method: string, path: string, body?: unknown, headers: Record<string, string> = {}) =>
  dispatch(new Request(`http://warg.test${path}`, { method, headers: { ...(key ? { Authorization: `Bearer ${key}` } : {}), ...headers }, body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body) }));

export const check = async (key: string, body: unknown, headers?: Record<string, string>) => {
  const res = await call(key, "POST", "/v1/checks", body, headers);
  return { status: res.status, headers: res.headers, body: (await res.json()) as Record<string, any> }; // eslint-disable-line @typescript-eslint/no-explicit-any
};

export type Setup = Awaited<ReturnType<typeof setup>>;
export type { Db };
