import { DatabaseNotConfigured } from "@/server/db/client";
import { newId } from "@/server/core/ids";

/** The errors the API can return. The docs' table is checked against this list by a test (tests/docs-contract.test.ts). */
export const ERROR_STATUS = {
  invalid_request: 400,
  unauthorized: 401,
  forbidden: 403,
  not_found: 404,
  idempotency_conflict: 409,
  already_decided: 409,
  undo_expired: 409,
  key_ended: 409,
  agent_exists: 409,
  not_earned: 409,
  rate_limited: 429,
  server_error: 500,
  service_unavailable: 503,
} as const;
export type ErrorCode = keyof typeof ERROR_STATUS;

/** Whether a browser says this request came from our own pages. A malformed Origin, such as `null`, is simply a no. */
export function fromOurPages(req: Request) {
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? new URL(req.url).host;
  if (!origin) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export class ApiError extends Error {
  constructor(
    readonly code: ErrorCode,
    message: string,
    readonly param?: string,
    readonly headers?: Record<string, string>,
  ) {
    super(message);
  }
}

export const json = (body: unknown, status = 200, headers?: Record<string, string>) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...headers } });

/**
 * Every endpoint runs inside this: each response carries a request id, known errors become the documented body, and an
 * unknown one is logged here and reaches the caller only as `server_error`, so nothing internal ever leaks.
 */
export function endpoint<C>(handler: (req: Request, ctx: C) => Promise<Response>) {
  return async (req: Request, ctx: C): Promise<Response> => {
    const requestId = newId("req");
    let res: Response;
    try {
      res = await handler(req, ctx);
    } catch (e) {
      if (e instanceof ApiError) {
        res = json({ error: { code: e.code, message: e.message, ...(e.param ? { param: e.param } : {}) } }, ERROR_STATUS[e.code], e.headers);
      } else if (e instanceof DatabaseNotConfigured) {
        res = json({ error: { code: "service_unavailable", message: "The Warg API is not available on this deployment yet." } }, 503);
      } else {
        console.error(`[${requestId}]`, e);
        res = json({ error: { code: "server_error", message: "Something failed on Warg's side. It is safe to retry with the same idempotency key." } }, 500);
      }
    }
    res.headers.set("Warg-Request-Id", requestId);
    return res;
  };
}
