import { randomBytes, timingSafeEqual } from "node:crypto";
import { WorkOS } from "@workos-inc/node";
import { z } from "zod";
import { actionTypes } from "@/lib/mock/registry";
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
export type Identity = { userId: string; email: string; emailVerified: boolean; sessionId: string | null; name?: string };
export type AuthProvider = {
  /** `provider` goes straight to Google or Microsoft, `organizationId` to a company's SSO; neither is WorkOS's own page. */
  authorizationUrl: (o: { redirectUri: string; state: string; provider?: string; organizationId?: string; loginHint?: string }) => string;
  exchange: (code: string) => Promise<Identity>;
  logoutUrl: (sessionId: string, returnTo: string) => string;
  /** The company whose SSO covers this email's domain, if any has set it up. */
  ssoOrganization: (domain: string) => Promise<string | null>;
  sendCode: (email: string) => Promise<void>;
  verifyCode: (email: string, code: string) => Promise<Identity>;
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
  const { userManagement, organizations } = new WorkOS(apiKey, { clientId });
  const identity = (r: Awaited<ReturnType<typeof userManagement.authenticateWithCode>>): Identity => ({
    userId: r.user.id,
    email: r.user.email,
    emailVerified: r.user.emailVerified,
    sessionId: sessionIdOf(r.accessToken),
    name: [r.user.firstName, r.user.lastName].filter(Boolean).join(" ") || undefined,
  });
  return {
    authorizationUrl: ({ redirectUri, state, provider, organizationId, loginHint }) =>
      userManagement.getAuthorizationUrl({ ...(organizationId ? { organizationId } : { provider: provider ?? "authkit" }), clientId, redirectUri, state, loginHint }),
    exchange: async (code) => identity(await userManagement.authenticateWithCode({ clientId, code })),
    logoutUrl: (sessionId, returnTo) => userManagement.getLogoutUrl({ sessionId, returnTo }),
    ssoOrganization: async (domain) => (await organizations.listOrganizations({ domains: [domain] })).data[0]?.id ?? null,
    sendCode: async (email) => void (await userManagement.createMagicAuth({ email })),
    verifyCode: async (email, code) => identity(await userManagement.authenticateWithMagicAuth({ clientId, email, code })),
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
type Intent = "signin" | "signup";
const problem = (code: string, intent: Intent = "signin", clearState = true) => {
  const h = new Headers();
  if (clearState) h.append("Set-Cookie", `${STATE_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure()}`);
  return redirect(h, `/${intent === "signup" ? "sign-up" : "sign-in"}?error=${code}`);
};

/** The session itself is out of reach of page scripts. The second cookie holds no secret: it only says one exists. */
function signedInHeaders(token: string, location: string) {
  const h = new Headers({ Location: location });
  h.append("Set-Cookie", `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${HOURS * 3600}${secure()}`);
  h.append("Set-Cookie", `${LIVE_COOKIE}=1; Path=/; SameSite=Lax; Max-Age=${HOURS * 3600}${secure()}`);
  return h;
}

/** What WorkOS said when it refused, for the deployment's logs. Addresses are removed: logs are not for personal data. */
function logAuthFailure(step: string, e: unknown) {
  const { status, code, name, message } = (e ?? {}) as { status?: number; code?: string; name?: string; message?: string };
  console.error(`auth ${step} failed`, JSON.stringify({ status, code, name, message: message?.replace(/\S+@\S+/g, "[email]").slice(0, 300) }));
}

const PROVIDERS: Record<string, string> = { google: "GoogleOAuth", microsoft: "MicrosoftOAuth" };

/**
 * Starts sign-in with Google, Microsoft or a company's SSO: remembers a random state in this browser, carrying whether
 * the person is signing up, and sends them on. With no `provider`, WorkOS's own page (its "initiate login" address).
 */
export async function startSignIn(req: Request) {
  const q = new URL(req.url).searchParams;
  const intent: Intent = q.get("intent") === "signup" ? "signup" : "signin";
  const auth = authProvider();
  if (!auth) return problem("unavailable", intent, false);
  const email = q.get("email") ?? undefined;
  let organizationId: string | undefined;
  if (q.get("provider") === "sso") {
    const domain = email?.split("@")[1]?.toLowerCase();
    organizationId = (domain && (await auth.ssoOrganization(domain).catch(() => null))) || undefined;
    if (!organizationId) return problem("no_sso", intent, false);
  }
  const state = `${randomBytes(32).toString("base64url")}.${intent}`;
  const h = new Headers();
  h.append("Set-Cookie", `${STATE_COOKIE}=${state}; Path=/; HttpOnly; SameSite=Lax; Max-Age=600${secure()}`);
  return redirect(h, auth.authorizationUrl({ redirectUri: process.env.WORKOS_REDIRECT_URI ?? `${new URL(req.url).origin}/auth/callback`, state, provider: PROVIDERS[q.get("provider") ?? ""], organizationId, loginHint: email }));
}

const NO_NAME = "My workspace";

/** A new workspace's name, from a work email's domain: ada@acme-labs.com is Acme Labs. A personal address gets a plain one. */
function workspaceName(email: string) {
  const domain = email.split("@")[1]?.toLowerCase() ?? "";
  const word = domain.split(".")[0] ?? "";
  if (!word || /^(gmail|googlemail|outlook|hotmail|live|yahoo|icloud|me|proton|protonmail|aol)$/.test(word)) return NO_NAME;
  return word.split("-").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
}

/**
 * Starts a Warg session for someone WorkOS has confirmed. The email counts only if verified, because that address is what
 * first matches a person here. Someone new gets a workspace of their own if they chose to sign up, and nothing if not.
 */
async function startSession(who: Identity, intent: Intent): Promise<{ token: string; next: string } | { problem: string }> {
  if (!who.emailVerified) return { problem: "unverified" };
  const { token, hash } = mintSession();
  const db = await getDb();
  const signIn = await db.query<{ outcome: string }>("SELECT warg_sign_in($1, $2, $3, $4, $5, $6) AS outcome", [who.userId, who.email, newId("ses"), hash, HOURS, who.sessionId]);
  let outcome = signIn.rows[0]!.outcome;
  if (outcome === "no_workspace" && intent === "signup") {
    const made = await db.query<{ outcome: string }>("SELECT warg_sign_up($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) AS outcome", [who.userId, who.email, who.name ?? who.email.split("@")[0], newId("wsp"), workspaceName(who.email), actionTypes.map((t) => t.id), newId("ses"), hash, HOURS, who.sessionId]);
    outcome = made.rows[0]!.outcome;
  }
  if (outcome !== "ok") return { problem: outcome };
  const state = await setupOf(hash);
  return { token, next: state?.needsSetup ? "/welcome" : "/approvals" };
}

async function setupOf(hash: string) {
  const db = await getDb();
  const row = (await db.query<{ needs_setup: boolean; person_name: string; email: string; workspace_name: string }>("SELECT * FROM warg_setup_state($1)", [hash])).rows[0];
  if (!row) return null;
  // What signing up had to guess is left blank, for the person to say.
  return { needsSetup: row.needs_setup, name: row.person_name === row.email.split("@")[0] ? "" : row.person_name, company: row.workspace_name === NO_NAME ? "" : row.workspace_name };
}

/** Whether a signed-in person still has onboarding ahead of them, and what it starts from. Null when the session is not one. */
export const setupState = (token: string) => setupOf(sha256(token));

function sameState(a: string | undefined, b: string | null) {
  if (!a || !b) return false;
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/** The return from WorkOS, in the browser that left for it. */
export async function finishSignIn(req: Request) {
  const auth = authProvider();
  if (!auth) return problem("unavailable");
  const q = new URL(req.url).searchParams;
  const code = q.get("code");
  const state = q.get("state");
  const intent: Intent = state?.endsWith(".signup") ? "signup" : "signin";
  if (!code || !sameState(cookieOf(req, STATE_COOKIE), state)) return problem("failed", intent);
  let who;
  try {
    who = await auth.exchange(code);
  } catch (e) {
    logAuthFailure("exchange", e);
    return problem("failed", intent);
  }
  const out = await startSession(who, intent);
  if ("problem" in out) return problem(out.problem, intent);
  const h = signedInHeaders(out.token, out.next);
  h.append("Set-Cookie", `${STATE_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure()}`);
  return new Response(null, { status: 303, headers: h });
}

const CODES_PER_HOUR = 10;
const email = z.email().max(320);

/** Emails a six-digit code. The answer is the same whether or not an account exists, so this reveals nobody's email. */
export async function sendSignInCode(req: Request) {
  const auth = authProvider();
  if (!auth || !fromOurPages(req)) return Response.json({ error: "Sign-in is not available right now." }, { status: 403 });
  const body = (await req.json().catch(() => null)) as { email?: unknown } | null;
  const address = email.safeParse(body?.email);
  if (!address.success) return Response.json({ error: "Enter a valid email address." }, { status: 400 });
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const db = await getDb();
  const hits = await db.query<{ hits: number }>("SELECT warg_lead_rate_hit($1) AS hits", [sha256(`code:${ip}`)]);
  if (Number(hits.rows[0]!.hits) > CODES_PER_HOUR) return Response.json({ error: "Too many codes requested. Try again in an hour." }, { status: 429 });
  try {
    await auth.sendCode(address.data);
  } catch (e) {
    logAuthFailure("sendCode", e);
    return Response.json({ error: "We could not send a code. Try again." }, { status: 502 });
  }
  return Response.json({ ok: true });
}

/** Checks the emailed code and starts the session. */
export async function verifySignInCode(req: Request) {
  const auth = authProvider();
  if (!auth || !fromOurPages(req)) return Response.json({ error: "Sign-in is not available right now." }, { status: 403 });
  const body = (await req.json().catch(() => null)) as { email?: unknown; code?: unknown; intent?: unknown } | null;
  const address = email.safeParse(body?.email);
  if (!address.success || typeof body?.code !== "string" || !/^\d{6}$/.test(body.code)) return Response.json({ error: "That code is not right." }, { status: 400 });
  let who;
  try {
    who = await auth.verifyCode(address.data, body.code);
  } catch (e) {
    logAuthFailure("verifyCode", e);
    return Response.json({ error: "That code is not right, or it has expired." }, { status: 400 });
  }
  const out = await startSession(who, body.intent === "signup" ? "signup" : "signin");
  if ("problem" in out) return Response.json({ problem: out.problem }, { status: 403 });
  const h = signedInHeaders(out.token, out.next);
  h.delete("Location");
  h.set("Content-Type", "application/json");
  return new Response(JSON.stringify({ next: out.next }), { status: 200, headers: h });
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
  return new Response(JSON.stringify({ logout_url: auth.logoutUrl(authSession, `${new URL(req.url).origin}/sign-in`) }), { status: 200, headers: h });
}
