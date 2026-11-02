import { createSession } from "@/server/admin";
import { sha256 } from "@/server/core/canonical";
import { getDb } from "@/server/db/client";
import { LIVE_COOKIE } from "@/lib/live";
import { SESSION_COOKIE } from "./auth";

const secure = () => (process.env.NODE_ENV === "production" ? "; Secure" : "");
const HOURS = 12;

/** The session itself is out of reach of page scripts. The second cookie holds no secret: it only says one exists. */
function signedInHeaders(token: string, location: string) {
  const h = new Headers({ Location: location });
  h.append("Set-Cookie", `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${HOURS * 3600}${secure()}`);
  h.append("Set-Cookie", `${LIVE_COOKIE}=1; Path=/; SameSite=Lax; Max-Age=${HOURS * 3600}${secure()}`);
  return h;
}

/**
 * Sign-in for a laptop, until WorkOS is connected: choose a seeded person and you are them. A deployed server answers
 * 404, because this checks nothing about who is asking.
 */
export async function devSignIn(req: Request) {
  if (process.env.NODE_ENV === "production" || process.env.VERCEL) return new Response("Not found", { status: 404 });
  const q = new URL(req.url).searchParams;
  const mode = q.get("mode") === "live" ? "live" : "test";
  const db = await getDb();
  const { token } = await createSession(db, q.get("workspace") ?? "wsp_fieldstone", q.get("person") ?? "usr_maya", mode, HOURS);
  return new Response(null, { status: 303, headers: signedInHeaders(token, new URL("/approvals", req.url).pathname) });
}

/** Ends the session on the server as well as in this browser, so a copied cookie stops working too. */
export async function signOut(req: Request) {
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (!origin || new URL(origin).host !== host) return new Response("Forbidden", { status: 403 });
  const token = (req.headers.get("cookie") ?? "").split(";").map((c) => c.trim().split("=")).find(([k]) => k === SESSION_COOKIE)?.[1];
  if (token) await (await getDb()).query("SELECT warg_end_session($1)", [sha256(token)]);
  const h = new Headers();
  h.append("Set-Cookie", `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure()}`);
  h.append("Set-Cookie", `${LIVE_COOKIE}=; Path=/; SameSite=Lax; Max-Age=0${secure()}`);
  return new Response(null, { status: 204, headers: h });
}
