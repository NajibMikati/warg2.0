import { createHash, randomUUID } from "node:crypto";
import { isIP } from "node:net";
import { z } from "zod";
import { canonical } from "@/server/core/canonical";
import { open, seal, SecretsNotConfigured } from "@/server/core/secret-box";
import { newId } from "@/server/core/ids";
import type { Step, Value } from "@/server/core/grade";
import type { Tx } from "@/server/db/client";
import { asCaller, authenticate, PERSON_SCOPE, type Caller } from "./auth";
import { parse, readJson } from "./checks";
import { ApiError, endpoint, json } from "./http";
import { appendEvent } from "./ledger";
import { loadTask, recordStep } from "./tasks";

/**
 * Shadow without code. Warg is an MCP server in front of the agent's own: point the agent's MCP client at
 * /v1/mcp/{workflow} instead of at the real server, and nothing else changes. Reads pass through to the real server.
 * Writes go through the workflow's autonomy level, exactly as /v1/cases/{id}/actions answers them: captured and answered
 * (shadow), held for a person, or forwarded to the real server (allowed, or approved).
 *
 * A tool is a read when the proxy's `reads` names it, or when the real server marks it `readOnlyHint` and `writes` does
 * not name it. Every other tool is a write: when Warg cannot tell, it treats an action as one that changes something.
 *
 * Streamable HTTP, answered with JSON. Warg keeps no stream open and holds no state between requests: each call to the
 * real server opens its own session there.
 */

const PROTOCOL = "2025-06-18";
const UPSTREAM_TIMEOUT_MS = 20_000;
const MAX_FIELD = 500;
const MAX_UPSTREAM_BYTES = 4 * 1024 * 1024;

/** Seams for tests: the network, and how long a held write waits for a person inside one call. */
export const mcpRuntime = { fetch: (input: string, init: RequestInit) => fetch(input, init), holdWaitMs: 20_000, pollMs: 1000 };

type IdCtx = { params: Promise<{ id: string }> };
type Rpc = { jsonrpc: "2.0"; id?: string | number | null; method: string; params?: Record<string, unknown> };
type ProxyRow = { task_id: string; upstream_url: string; sealed_headers: string | null; header_hints: Record<string, string>; reads: string[]; writes: string[]; updated_by: string; updated_at: unknown };
type Proxy = { url: string; headers: Record<string, string>; reads: string[]; writes: string[] };
type Tool = { name: string; annotations?: { readOnlyHint?: boolean } };

/* ------------------------------------------------------------------------------------------------ The upstream address */

const PRIVATE_V4 = [/^10\./, /^127\./, /^0\./, /^169\.254\./, /^192\.168\./, /^172\.(1[6-9]|2\d|3[01])\./, /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./];

/**
 * The real server must be a public https address. A private, loopback or link-local address, or a name that only means
 * something inside a network, is refused, so the proxy cannot be pointed at Warg's own infrastructure.
 */
export function publicUpstream(raw: string) {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return "upstream_url must be a full URL, such as https://mcp.example.com/mcp.";
  }
  const allowHttp = process.env.WARG_MCP_ALLOW_HTTP === "1";
  if (u.protocol !== "https:" && !(allowHttp && u.protocol === "http:")) return "upstream_url must use https.";
  if (u.username || u.password) return "Put credentials in headers, not in the URL.";
  const host = u.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (allowHttp && host === "upstream.test") return null;
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal") || !host.includes(".")) return "upstream_url must be a public address.";
  const ip = isIP(host);
  if (ip === 4 && PRIVATE_V4.some((r) => r.test(host))) return "upstream_url must be a public address.";
  if (ip === 6 && (host === "::1" || host === "::" || /^f[cd]/.test(host) || /^fe[89ab]/.test(host) || host.startsWith("::ffff:"))) return "upstream_url must be a public address.";
  return null;
}

/* ------------------------------------------------------------------------------------------------ The proxy's settings */

const proxyBody = z.strictObject({
  upstream_url: z.string().min(1).max(2000),
  /** Left out, the headers already stored stay. An empty object removes them. */
  headers: z.record(z.string().regex(/^[A-Za-z0-9-]{1,64}$/, "Header names are letters, digits and hyphens."), z.string().min(1).max(4000)).refine((h) => Object.keys(h).length <= 10, "Up to 10 headers.").optional(),
  reads: z.array(z.string().min(1).max(128)).max(200).default([]),
  writes: z.array(z.string().min(1).max(128)).max(200).default([]),
});

const hint = (v: string) => (v.length > 8 ? `…${v.slice(-4)}` : "…");
const proxyOut = (req: Request, r: ProxyRow) => ({
  task_id: r.task_id,
  url: `${new URL(req.url).origin}/v1/mcp/${r.task_id}`,
  upstream_url: r.upstream_url,
  headers: r.header_hints,
  reads: r.reads,
  writes: r.writes,
  updated_by: r.updated_by,
  updated_at: r.updated_at,
});

/** A person points a workflow's proxy at the agent's real MCP server. Headers are sealed before they are stored. */
export const setProxy = endpoint(async (req: Request, ctx: IdCtx) => {
  const { db, caller } = await authenticate(req, PERSON_SCOPE, "other");
  const { id } = await ctx.params;
  const input = parse(proxyBody, await readJson(req));
  const bad = publicUpstream(input.upstream_url);
  if (bad) throw new ApiError("invalid_request", bad, "upstream_url");
  const both = input.reads.filter((r) => input.writes.includes(r));
  if (both.length) throw new ApiError("invalid_request", `${both[0]} is listed as both a read and a write.`, "reads");
  let sealed: string | null = null;
  try {
    sealed = input.headers && Object.keys(input.headers).length ? seal(JSON.stringify(input.headers), `mcp:${id}`) : null;
  } catch (e) {
    if (e instanceof SecretsNotConfigured) throw new ApiError("service_unavailable", "Warg cannot store credentials here yet. Try again later.");
    throw e;
  }
  const hints = Object.fromEntries(Object.entries(input.headers ?? {}).map(([k, v]) => [k, hint(v)]));
  const out = await asCaller(db, caller, async (tx) => {
    await loadTask(tx, id);
    const row = (
      await tx.query<ProxyRow>(
        `INSERT INTO mcp_proxies (workspace_id, mode, task_id, upstream_url, sealed_headers, header_hints, reads, writes, updated_by)
         VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7::jsonb, $8::jsonb, $9)
         ON CONFLICT (workspace_id, mode, task_id) DO UPDATE SET upstream_url = EXCLUDED.upstream_url,
           sealed_headers = CASE WHEN $10 THEN mcp_proxies.sealed_headers ELSE EXCLUDED.sealed_headers END,
           header_hints = CASE WHEN $10 THEN mcp_proxies.header_hints ELSE EXCLUDED.header_hints END, reads = EXCLUDED.reads, writes = EXCLUDED.writes, updated_by = EXCLUDED.updated_by, updated_at = now()
         RETURNING *`,
        [caller.workspaceId, caller.mode, id, input.upstream_url, sealed, JSON.stringify(hints), JSON.stringify(input.reads), JSON.stringify(input.writes), caller.person!.id, input.headers === undefined],
      )
    ).rows[0]!;
    await appendEvent(tx, caller, { type: "mcp.connected", subject: id, occurredAt: new Date(), payload: { by: caller.person!.id, upstream_url: input.upstream_url, headers: hints, reads: input.reads, writes: input.writes } });
    return proxyOut(req, row);
  });
  return json(out);
});

export const getProxy = endpoint(async (req: Request, ctx: IdCtx) => {
  const { db, caller } = await authenticate(req, ["records:read", PERSON_SCOPE], "other");
  const { id } = await ctx.params;
  const out = await asCaller(db, caller, async (tx) => {
    await loadTask(tx, id);
    const row = (await tx.query<ProxyRow>("SELECT * FROM mcp_proxies WHERE task_id = $1", [id])).rows[0];
    if (!row) throw new ApiError("not_found", `${id} has no MCP proxy yet.`);
    return proxyOut(req, row);
  });
  return json(out);
});

async function loadProxy(tx: Tx, taskId: string): Promise<Proxy> {
  await loadTask(tx, taskId);
  const row = (await tx.query<ProxyRow>("SELECT * FROM mcp_proxies WHERE task_id = $1", [taskId])).rows[0];
  if (!row) throw new ApiError("not_found", `${taskId} has no MCP proxy yet. Connect one in the workflow's settings, or with POST /v1/tasks/${taskId}/mcp.`);
  return { url: row.upstream_url, headers: row.sealed_headers ? (JSON.parse(open(row.sealed_headers, `mcp:${taskId}`)) as Record<string, string>) : {}, reads: row.reads, writes: row.writes };
}

/* ------------------------------------------------------------------------------------------------ Talking to the real server */

class UpstreamError extends Error {}

/** A JSON-RPC answer, from a JSON body or from the first matching event of a stream. */
async function readAnswer(res: Response, id: number) {
  const type = res.headers.get("content-type") ?? "";
  const text = await res.text();
  if (text.length > MAX_UPSTREAM_BYTES) throw new UpstreamError("The MCP server's answer is too large to pass on.");
  const messages: { id?: unknown; result?: unknown; error?: { message?: string } }[] = [];
  if (type.includes("text/event-stream")) {
    for (const line of text.split(/\r?\n/)) if (line.startsWith("data:")) messages.push(JSON.parse(line.slice(5).trim() || "{}"));
  } else if (text.trim()) messages.push(JSON.parse(text));
  const m = messages.find((x) => x.id === id);
  if (!m) throw new UpstreamError("The MCP server did not answer.");
  if (m.error) throw new UpstreamError(m.error.message ?? "The MCP server refused the call.");
  return m.result;
}

/** One call to the real server, in a session of its own: initialize, initialized, then the call. */
async function upstream(proxy: Proxy, method: string, params: unknown) {
  const post = (body: unknown, session?: string) =>
    mcpRuntime.fetch(proxy.url, {
      method: "POST",
      headers: { ...proxy.headers, "Content-Type": "application/json", Accept: "application/json, text/event-stream", "MCP-Protocol-Version": PROTOCOL, ...(session ? { "Mcp-Session-Id": session } : {}) },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
      redirect: "error",
    });
  try {
    const init = await post({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: PROTOCOL, capabilities: {}, clientInfo: { name: "Warg", version: "3" } } });
    if (!init.ok) throw new UpstreamError(`The MCP server answered ${init.status}.`);
    await readAnswer(init, 1);
    const session = init.headers.get("mcp-session-id") ?? undefined;
    await post({ jsonrpc: "2.0", method: "notifications/initialized" }, session);
    const res = await post({ jsonrpc: "2.0", id: 2, method, params }, session);
    if (!res.ok) throw new UpstreamError(`The MCP server answered ${res.status}.`);
    return await readAnswer(res, 2);
  } catch (e) {
    if (e instanceof UpstreamError) throw e;
    throw new UpstreamError("The MCP server could not be reached.");
  }
}

/* ------------------------------------------------------------------------------------------------ The proxy itself */

const reply = (id: Rpc["id"], result: unknown) => json({ jsonrpc: "2.0", id: id ?? null, result });
const rpcError = (id: Rpc["id"], code: number, message: string) => json({ jsonrpc: "2.0", id: id ?? null, error: { code, message } });
const toolText = (text: string, isError = false, structured?: unknown) => ({ content: [{ type: "text", text }], ...(structured ? { structuredContent: structured } : {}), ...(isError ? { isError: true } : {}) });

/** A tool's arguments as a step's fields: strings, numbers and booleans as they are, anything else as short JSON. */
function fieldsOf(args: unknown): Step["fields"] {
  const out: Record<string, Value> = {};
  if (!args || typeof args !== "object") return out;
  for (const [k, v] of Object.entries(args as Record<string, unknown>).slice(0, 40)) {
    const key = k.slice(0, 64);
    if (typeof v === "string") out[key] = v.slice(0, MAX_FIELD);
    else if (typeof v === "number" && Number.isFinite(v)) out[key] = v;
    else if (typeof v === "boolean") out[key] = v;
    else if (v != null) out[key] = JSON.stringify(v).slice(0, MAX_FIELD);
  }
  return out;
}

/** The case a write belongs to: named by the agent with `Warg-Case`, or one per MCP session. Made live and open if new. */
async function caseFor(tx: Tx, caller: Caller, taskId: string, external: string) {
  const found = (await tx.query<{ id: string }>("SELECT id FROM cases WHERE task_id = $1 AND external_id = $2", [taskId, external])).rows[0];
  if (found) return found.id;
  const id = newId("cas");
  await tx.query("INSERT INTO cases (workspace_id, mode, id, task_id, external_id, source, opened_at) VALUES ($1, $2, $3, $4, $5, 'live', now()) ON CONFLICT (workspace_id, mode, task_id, external_id) DO NOTHING", [caller.workspaceId, caller.mode, id, taskId, external]);
  return (await tx.query<{ id: string }>("SELECT id FROM cases WHERE task_id = $1 AND external_id = $2", [taskId, external])).rows[0]!.id;
}

/** A value as JSON for a trace, cut to a size the record keeps. */
const clip = (v: unknown) => {
  const text = JSON.stringify(v ?? null);
  return text.length <= 16_000 ? v : { truncated: true, preview: text.slice(0, 2000) };
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const mcpPost = endpoint(async (req: Request, ctx: IdCtx) => {
  const { db, caller } = await authenticate(req, ["checks:write"], "checks");
  const { id: taskId } = await ctx.params;
  let msg: Rpc;
  try {
    msg = (await readJson(req)) as Rpc;
  } catch {
    return rpcError(null, -32700, "The body must be one JSON-RPC message.");
  }
  if (!msg || Array.isArray(msg) || msg.jsonrpc !== "2.0" || typeof msg.method !== "string") return rpcError(null, -32600, "One JSON-RPC 2.0 message per request.");
  if (msg.id === undefined) return new Response(null, { status: 202 });

  if (msg.method === "initialize") {
    const res = reply(msg.id, {
      protocolVersion: typeof msg.params?.protocolVersion === "string" ? msg.params.protocolVersion : PROTOCOL,
      capabilities: { tools: { listChanged: false } },
      serverInfo: { name: "Warg", version: "3" },
      instructions: "Tools are your own MCP server's, through Warg. Reads run as usual. Writes follow this workflow's autonomy level in Warg.",
    });
    res.headers.set("Mcp-Session-Id", randomUUID());
    return res;
  }
  if (msg.method === "ping") return reply(msg.id, {});

  const proxy = await asCaller(db, caller, (tx) => loadProxy(tx, taskId));
  try {
    if (msg.method !== "tools/call") return reply(msg.id, await upstream(proxy, msg.method, msg.params ?? {}));

    const name = typeof msg.params?.name === "string" ? msg.params.name : "";
    if (!name) return rpcError(msg.id, -32602, "tools/call needs a tool name.");
    const args = msg.params?.arguments ?? {};
    let read = proxy.reads.includes(name);
    if (!read && !proxy.writes.includes(name)) {
      const listed = (await upstream(proxy, "tools/list", {})) as { tools?: Tool[] };
      read = listed.tools?.find((t) => t.name === name)?.annotations?.readOnlyHint === true;
    }
    const external = req.headers.get("warg-case") ?? req.headers.get("mcp-session-id");
    if (read) {
      // A read runs on the real server, and joins the case's trace with what went in and came out, when the case is known.
      const began = Date.now();
      const result = await upstream(proxy, "tools/call", { name, arguments: args });
      if (external) {
        const ms = Date.now() - began;
        await asCaller(db, caller, async (tx) => recordStep(tx, caller, await caseFor(tx, caller, taskId, external.slice(0, 128)), { action: name.slice(0, 64), fields: {}, kind: "read", input: clip(args), output: clip(result), ms }));
      }
      return reply(msg.id, result);
    }

    if (!external) return reply(msg.id, toolText("Warg needs to know which case this is: send a Warg-Case header, or keep one MCP session per case.", true));
    const fields = fieldsOf(args);
    // The same call on the same case, retried, is one step. Named by what was called, so a retry needs no key.
    const key = createHash("sha256").update(canonical({ external: external.slice(0, 128), name, args })).digest("hex").slice(0, 40);
    const answer = await asCaller(db, caller, async (tx) => recordStep(tx, caller, await caseFor(tx, caller, taskId, external.slice(0, 128)), { action: name.slice(0, 64), fields, key }));
    if (answer.answer === "captured") return reply(msg.id, toolText(JSON.stringify(answer.reply), false, answer.reply));
    if (answer.answer === "held" && answer.hold) {
      let hold = answer.hold;
      const until = Date.now() + mcpRuntime.holdWaitMs;
      while (hold.status === "pending" && Date.now() < until) {
        await sleep(mcpRuntime.pollMs);
        hold = await asCaller(db, caller, async (tx) => (await tx.query<{ status: typeof hold.status; reason: string | null }>("SELECT status, reason FROM holds WHERE id = $1", [hold.id])).rows[0]!).then((h) => ({ ...hold, ...h }));
      }
      if (hold.status === "pending") return reply(msg.id, toolText(`This action is waiting for a person to approve it in Warg (${hold.id}). Call it again with the same arguments to continue once they decide.`, true));
      if (hold.status === "rejected") return reply(msg.id, toolText(`A person rejected this action in Warg${hold.reason ? `: ${hold.reason}` : "."} Do not retry it.`, true));
    }
    return reply(msg.id, await upstream(proxy, "tools/call", { name, arguments: args }));
  } catch (e) {
    if (e instanceof UpstreamError) return rpcError(msg.id, -32603, e.message);
    throw e;
  }
});

/** No stream to resume: every answer comes back on its own POST. */
export const mcpGet = endpoint(async () => new Response(null, { status: 405, headers: { Allow: "POST, DELETE" } }));
/** Warg keeps nothing per session, so ending one has nothing to clear. */
export const mcpDelete = endpoint(async () => new Response(null, { status: 204 }));
