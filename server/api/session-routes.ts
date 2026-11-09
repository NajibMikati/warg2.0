import { randomBytes, timingSafeEqual } from "node:crypto";
import { WorkOS } from "@workos-inc/node";
import { createSession } from "@/server/admin";
import { sha256 } from "@/server/core/canonical";
import { newId } from "@/server/core/ids";
import { getDb } from "@/server/db/client";
import { LIVE_COOKIE } from "@/lib/live";
import { mintSession, SESSION_COOKIE } from "./auth";
import { fromOurPages } from "./http";

const secure = () => (process.env.NODE_ENV === "production" ? "; Secure" : "");
const HOURS = 12;
/** Ties the return from WorkOS to the browser that left for it, so nobody can sign someone else in to their own account. */
const STATE_COOKIE = process.env.NODE_ENV === "production" ? "__Host-warg_auth_state" : "warg_auth_state";

/** What Warg needs from the identity provider. WorkOS in production; tests give their own. */
export type AuthProvider = {
  authorizationUrl: (o: { redirectUri: string; state: string }) => string;
  exchange: (code: string) => Promise<{ userId: string; email: string; emailVerified: boolean; sessionId: string | null }>;
  logoutUrl: (sessionId: string, returnTo: string) => string;
};

/** The WorkOS session id, from the `sid` claim of an access token just received from WorkOS over TLS. */
function sessionIdOf(accessToken: string) {
  try {
    return (JSON.parse(Buffer.from(accessToken.split(".")[1] ?? "", "base64url").toString()) as { sid?: string }).sid ?? null;
  } catch {
    return null;
  }
}

function workosProvider(): AuthProvider | null {
  const apiKey = process.env.WORKOS_API_KEY;
  const clientId = process.env.WORKOS_CLIENT_ID;
  if (!apiKey || !clientId) return null;
  const { userManagement } = new WorkOS(apiKey, { clientId });
  return {
    authorizationUrl: ({ redirectUri, state }) => userManagement.getAuthorizationUrl({ provider: "authkit", clientId, redirectUri, state }),
    exchange: async (code) => {
      const r = await userManagement.authenticateWithCode({ clientId, code });
      return { userId: r.user.id, email: r.user.email, emailVerified: r.user.emailVerified, sessionId: sessionIdOf(r.accessToken) };
    },
    logoutUrl: (sessionId, returnTo) => userManagement.getLogoutUrl({ sessionId, returnTo }),
  };
}

let provider: AuthProvider | null | undefined;
const authProvider = () => (provider === undefined ? (provider = workosProvider()) : provider);
/** Points sign-in at a given provider. Tests use this. */
export const setAuthProvider = (p: AuthProvider | null) => {
  provider = p;
};
/** Whether real sign-in is set up on this deployment. Until it is, /sign-in stays the demo's. */
export const signInConfigured = () => authProvider() !== null;

const cookieOf = (req: Request, name: string) => (req.headers.get("cookie") ?? "").split(";").map((c) => c.trim().split("=")).find(([k]) => k === name)?.[1];
const redirect = (headers: Headers, location: string) => {
  headers.set("Location", location);
  return new Response(null, { status: 303, headers });
};
const problem = (code: string, clearState = true) => {
  const h = new Headers();
  if (clearState) h.append("Set-Cookie", `${STATE_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure()}`);
  return redirect(h, `/sign-in?error=${code}`);
};

/** The session itself is out of reach of page scripts. The second cookie holds no secret: it only says one exists. */
function signedInHeaders(token: string, location: string) {
  const h = new Headers({ Location: location });
  h.append("Set-Cookie", `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${HOURS * 3600}${secure()}`);
  h.append("Set-Cookie", `${LIVE_COOKIE}=1; Path=/; SameSite=Lax; Max-Age=${HOURS * 3600}${secure()}`);
  return h;
}

/** Starts sign-in: remembers a random state in this browser, and sends it to WorkOS. */
export async function startSignIn(req: Request) {
  const auth = authProvider();
  if (!auth) return problem("unavailable", false);
  const state = randomBytes(32).toString("base64url");
  const h = new Headers();
  h.append("Set-Cookie", `${STATE_COOKIE}=${state}; Path=/; HttpOnly; SameSite=Lax; Max-Age=600${secure()}`);
  return redirect(h, auth.authorizationUrl({ redirectUri: process.env.WORKOS_REDIRECT_URI ?? `${new URL(req.url).origin}/auth/callback`, state }));
}

function sameState(a: string | undefined, b: string | null) {
  if (!a || !b) return false;
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/**
 * The return from WorkOS. The email counts only if WorkOS says it is verified, because that address is what first
 * matches a person here. Anyone Warg has no record of is told so and gets no session.
 */
export async function finishSignIn(req: Request) {
  const auth = authProvider();
  if (!auth) return problem("unavailable");
  const q = new URL(req.url).searchParams;
  const code = q.get("code");
  if (!code || !sameState(cookieOf(req, STATE_COOKIE), q.get("state"))) return problem("failed");
  let who;
  try {
    who = await auth.exchange(code);
  } catch {
    return problem("failed");
  }
  if (!who.emailVerified) return problem("unverified");
  const { token, hash } = mintSession();
  const db = await getDb();
  const { rows } = await db.query<{ outcome: string }>("SELECT warg_sign_in($1, $2, $3, $4, $5, $6) AS outcome", [who.userId, who.email, newId("ses"), hash, HOURS, who.sessionId]);
  const outcome = rows[0]!.outcome;
  if (outcome !== "ok") return problem(outcome);
  const h = signedInHeaders(token, "/approvals");
  h.append("Set-Cookie", `${STATE_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure()}`);
  return new Response(null, { status: 303, headers: h });
}

/**
 * Sign-in for a laptop: choose a seeded person and you are them. A deployed server answers 404, because this checks
 * nothing about who is asking.
 */
export async function devSignIn(req: Request) {
  if (process.env.NODE_ENV === "production" || process.env.VERCEL) return new Response("Not found", { status: 404 });
  const q = new URL(req.url).searchParams;
  const mode = q.get("mode") === "live" ? "live" : "test";
  const db = await getDb();
  const { token } = await createSession(db, q.get("workspace") ?? "wsp_fieldstone", q.get("person") ?? "usr_maya", mode, HOURS);
  return new Response(null, { status: 303, headers: signedInHeaders(token, new URL("/approvals", req.url).pathname) });
}

/**
 * Ends the session on the server as well as in this browser, so a copied cookie stops working too. A WorkOS session
 * behind it has to end as well, or the next sign-in would pass straight through: the browser is given where to go for that.
 */
export async function signOut(req: Request) {
  if (!fromOurPages(req)) return new Response("Forbidden", { status: 403 });
  const token = cookieOf(req, SESSION_COOKIE);
  const db = await getDb();
  let authSession: string | null = null;
  if (token) {
    authSession = (await db.query<{ id: string | null }>("SELECT warg_session_auth_id($1) AS id", [sha256(token)])).rows[0]?.id ?? null;
    await db.query("SELECT warg_end_session($1)", [sha256(token)]);
  }
  const h = new Headers();
  h.append("Set-Cookie", `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure()}`);
  h.append("Set-Cookie", `${LIVE_COOKIE}=; Path=/; SameSite=Lax; Max-Age=0${secure()}`);
  const auth = authProvider();
  if (!authSession || !auth) return new Response(null, { status: 204, headers: h });
  h.set("Content-Type", "application/json");
  return new Response(JSON.stringify({ logout_url: auth.logoutUrl(authSession, `${new URL(req.url).origin}/sign-in?signed_out=1`) }), { status: 200, headers: h });
}
