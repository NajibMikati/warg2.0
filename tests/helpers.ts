import { createApiKey } from "@/server/admin";
import { createCheck } from "@/server/api/checks";
import { getAction, getDecision, listActions, listAgents, listDecisions, listRecordEvents, updateAgent, verifyTheRecord } from "@/server/api/records";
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
  if (m === "GET" && path === "/v1/actions") return listActions(req, undefined);
  if (m === "GET" && (hit = /^\/v1\/actions\/([^/]+)$/.exec(path))) return getAction(req, withId(hit[1]!));
  if (m === "GET" && path === "/v1/decisions") return listDecisions(req, undefined);
  if (m === "GET" && (hit = /^\/v1\/decisions\/([^/]+)$/.exec(path))) return getDecision(req, withId(hit[1]!));
  if (m === "GET" && path === "/v1/agents") return listAgents(req, undefined);
  if (m === "PATCH" && (hit = /^\/v1\/agents\/([^/]+)$/.exec(path))) return updateAgent(req, withId(hit[1]!));
  if (m === "GET" && path === "/v1/record/events") return listRecordEvents(req, undefined);
  if (m === "GET" && path === "/v1/record/verify") return verifyTheRecord(req, undefined);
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
