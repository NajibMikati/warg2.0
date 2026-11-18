import { randomBytes } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { createSession } from "@/server/admin";
import { mcpRuntime, publicUpstream } from "@/server/api/mcp";
import { call, setup, type Setup } from "./helpers";

process.env.WARG_SECRETS_KEY ??= randomBytes(32).toString("base64");
process.env.WARG_MCP_ALLOW_HTTP = "1";

let s: Setup;
let priya: string;
let taskId: string;
const body = async (res: Response) => (await res.json()) as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

/** The agent's real MCP server: an order lookup that is read-only, and a refund that is not. Every call is counted. */
const ran: { name: string; args: unknown; auth: string | null }[] = [];
const TOOLS = [
  { name: "look_up_order", inputSchema: { type: "object" }, annotations: { readOnlyHint: true } },
  { name: "issue_refund", inputSchema: { type: "object" } },
];
mcpRuntime.fetch = async (url, init) => {
  expect(url).toBe("http://upstream.test/mcp");
  const msg = JSON.parse(String(init.body));
  const auth = new Headers(init.headers).get("authorization");
  if (msg.id === undefined) return new Response(null, { status: 202 });
  const answer = (result: unknown) => new Response(JSON.stringify({ jsonrpc: "2.0", id: msg.id, result }), { headers: { "content-type": "application/json", "mcp-session-id": "up_1" } });
  if (msg.method === "initialize") return answer({ protocolVersion: "2025-06-18", capabilities: { tools: {} }, serverInfo: { name: "shop" } });
  if (msg.method === "tools/list") return answer({ tools: TOOLS });
  if (msg.method === "tools/call") {
    ran.push({ name: msg.params.name, args: msg.params.arguments, auth });
    // Answered as a stream, the way many servers answer: Warg reads either.
    const text = `event: message\ndata: ${JSON.stringify({ jsonrpc: "2.0", id: msg.id, result: { content: [{ type: "text", text: `${msg.params.name} done` }] } })}\n\n`;
    return new Response(text, { headers: { "content-type": "text/event-stream" } });
  }
  return answer({});
};
mcpRuntime.holdWaitMs = 1500;
mcpRuntime.pollMs = 50;

const rpc = (method: string, params: unknown, headers: Record<string, string> = {}) => call(s.liveKey, "POST", `/v1/mcp/${taskId}`, { jsonrpc: "2.0", id: 7, method, params }, headers);
const refund = (amount: number, ticket: string) => rpc("tools/call", { name: "issue_refund", arguments: { order: "ord_1", amount } }, { "Warg-Case": ticket });

beforeAll(async () => {
  s = await setup();
  priya = (await createSession(s.db, s.workspace, "usr_priya", "live")).token;
  taskId = (await body(await call(priya, "POST", "/v1/tasks", { name: "Refunds", bar: 0.9, fields: [{ name: "amount", kind: "amount", tolerance: 0 }] }))).id;
});

describe("connecting the proxy", () => {
  it("refuses private, loopback and plain-http addresses", () => {
    delete process.env.WARG_MCP_ALLOW_HTTP;
    for (const u of ["http://mcp.example.com", "https://localhost/mcp", "https://127.0.0.1/x", "https://10.0.0.8/x", "https://169.254.169.254/latest", "https://[::1]/x", "https://db.internal/x", "https://intranet/x", "https://a:b@mcp.example.com/x"]) expect(publicUpstream(u), u).not.toBeNull();
    expect(publicUpstream("https://mcp.example.com/mcp")).toBeNull();
    process.env.WARG_MCP_ALLOW_HTTP = "1";
  });

  it("needs a person, seals the headers, and shows only their last characters", async () => {
    const config = { upstream_url: "http://upstream.test/mcp", headers: { Authorization: "Bearer shop_secret_123456" } };
    expect((await call(s.liveKey, "POST", `/v1/tasks/${taskId}/mcp`, config)).status).toBe(403);
    const out = await body(await call(priya, "POST", `/v1/tasks/${taskId}/mcp`, config));
    expect(out).toMatchObject({ url: `http://warg.test/v1/mcp/${taskId}`, headers: { Authorization: "…3456" } });
    const { rows } = await s.db.query<{ sealed_headers: string }>("SELECT sealed_headers FROM mcp_proxies WHERE task_id = $1", [taskId]);
    expect(rows[0]!.sealed_headers).not.toContain("shop_secret");
    expect(JSON.stringify(await body(await call(priya, "GET", `/v1/tasks/${taskId}/mcp`)))).not.toContain("shop_secret");
    // Changing the tools without re-entering the credential keeps it.
    expect(await body(await call(priya, "POST", `/v1/tasks/${taskId}/mcp`, { upstream_url: config.upstream_url, reads: [] }))).toMatchObject({ headers: { Authorization: "…3456" } });
  });
});

describe("the agent, through Warg", () => {
  it("answers initialize itself and lists the real server's tools", async () => {
    const init = await rpc("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "agent" } });
    expect(init.headers.get("mcp-session-id")).toBeTruthy();
    expect(await body(init)).toMatchObject({ result: { serverInfo: { name: "Warg" } } });
    expect((await body(await rpc("tools/list", {}))).result.tools.map((t: { name: string }) => t.name)).toEqual(["look_up_order", "issue_refund"]);
  });

  it("runs reads on the real server, with the sealed credentials", async () => {
    const out = await body(await rpc("tools/call", { name: "look_up_order", arguments: { order: "ord_1" } }));
    expect(out.result.content[0].text).toBe("look_up_order done");
    expect(ran.at(-1)).toMatchObject({ name: "look_up_order", auth: "Bearer shop_secret_123456" });
    // With the case named, the read joins its trace, and changes nothing that is graded.
    await rpc("tools/call", { name: "look_up_order", arguments: { order: "ord_9" } }, { "Warg-Case": "T-read" });
    const c = (await body(await call(priya, "GET", `/v1/tasks/${taskId}`))).cases.find((x: { external_id: string }) => x.external_id === "T-read");
    expect(c.ai).toEqual([expect.objectContaining({ action: "look_up_order", kind: "read", fields: {}, input: { order: "ord_9" }, output: { content: [{ type: "text", text: "look_up_order done" }] } })]);
  });

  it("captures writes in shadow: answered, recorded on a live case, never run", async () => {
    const before = ran.length;
    const out = await body(await refund(4200, "T-1"));
    expect(out.result.structuredContent).toMatchObject({ status: "succeeded", amount: 4200 });
    expect(ran.length).toBe(before);
    // A retry of the same call is the same step.
    await refund(4200, "T-1");
    const task = await body(await call(priya, "GET", `/v1/tasks/${taskId}`));
    const c = task.cases.find((x: { external_id: string }) => x.external_id === "T-1");
    expect(c).toMatchObject({ source: "live", ai: [{ action: "issue_refund", fields: { order: "ord_1", amount: 4200 }, answer: "captured" }] });
  });

  it("holds writes for a person, then runs them once approved", async () => {
    await call(priya, "POST", `/v1/tasks/${taskId}/autonomy`, { level: "approve" });
    const first = await body(await refund(900, "T-2"));
    expect(first.result).toMatchObject({ isError: true });
    expect(first.result.content[0].text).toMatch(/waiting for a person/);
    const hold = (await body(await call(priya, "GET", `/v1/tasks/${taskId}/holds`))).data.find((h: { status: string }) => h.status === "pending");
    await call(priya, "POST", `/v1/holds/${hold.id}/decide`, { decision: "approve" });
    const before = ran.length;
    const again = await body(await refund(900, "T-2"));
    expect(again.result.content[0].text).toBe("issue_refund done");
    expect(ran.length).toBe(before + 1);
  });

  it("tells the agent not to retry a rejected write, and never runs it", async () => {
    const pending = refund(700, "T-3");
    let hold: { id: string } | undefined;
    for (let i = 0; i < 40 && !hold; i++) {
      await new Promise((r) => setTimeout(r, 25));
      hold = (await body(await call(priya, "GET", `/v1/tasks/${taskId}/holds`))).data.find((h: { status: string; case_id: string }) => h.status === "pending");
    }
    await call(priya, "POST", `/v1/holds/${hold!.id}/decide`, { decision: "reject", reason: "Order already refunded." });
    const before = ran.length;
    const out = await body(await pending);
    expect(out.result.content[0].text).toMatch(/rejected this action in Warg: Order already refunded/);
    expect(ran.length).toBe(before);
  });

  it("asks which case a write belongs to when it cannot tell", async () => {
    const out = await body(await rpc("tools/call", { name: "issue_refund", arguments: { amount: 1 } }));
    expect(out.result.content[0].text).toMatch(/Warg-Case/);
  });

  it("refuses a workflow with no proxy, and a malformed message", async () => {
    const other = (await body(await call(priya, "POST", "/v1/tasks", { name: "Other", bar: 0.9, fields: [{ name: "a", kind: "exact" }] }))).id;
    expect((await call(s.liveKey, "POST", `/v1/mcp/${other}`, { jsonrpc: "2.0", id: 1, method: "tools/list" })).status).toBe(404);
    expect((await body(await call(s.liveKey, "POST", `/v1/mcp/${taskId}`, [{ jsonrpc: "2.0", id: 1, method: "ping" }]))).error.code).toBe(-32600);
    expect((await call(s.liveKey, "POST", `/v1/mcp/${taskId}`, { jsonrpc: "2.0", method: "notifications/initialized" })).status).toBe(202);
  });
});
