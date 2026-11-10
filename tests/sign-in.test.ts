import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { addPerson, createWorkspace } from "@/server/admin";
import { finishSignIn, sendSignInCode, setAuthProvider, setupState, signOut, startSignIn, verifySignInCode, type AuthProvider } from "@/server/api/session-routes";
import { call, setup, type Setup } from "./helpers";

let s: Setup;
beforeAll(async () => {
  s = await setup();
});
afterAll(() => s.db.close());
afterEach(() => setAuthProvider(null));

type Who = Awaited<ReturnType<AuthProvider["exchange"]>>;
const person = (over: Partial<Who> = {}): Who => ({ userId: "user_a", email: "priya@fieldstone.com", emailVerified: true, sessionId: "session_a", ...over });
const useProvider = (who: Who | Error) =>
  setAuthProvider({
    authorizationUrl: ({ redirectUri, state }) => `https://auth.test/?redirect=${encodeURIComponent(redirectUri)}&state=${state}`,
    exchange: async () => {
      if (who instanceof Error) throw who;
      return who;
    },
    logoutUrl: (id, returnTo) => `https://auth.test/logout?sid=${id}&to=${encodeURIComponent(returnTo)}`,
    ssoOrganization: async (domain) => (domain === "bigco.test" ? "org_big" : null),
    sendCode: async () => {},
    verifyCode: async (_email, code) => {
      if (who instanceof Error || code !== "123456") throw new Error("bad code");
      return who;
    },
  });

const cookies = (r: Response) => r.headers.getSetCookie();
/** Leaves for the provider and comes back, as a browser would. */
async function signIn(state?: string, query = "") {
  const out = await startSignIn(new Request(`http://warg.test/auth/login${query}`));
  const sent = /state=([^&]+)/.exec(out.headers.get("location")!)![1]!;
  const cookie = cookies(out)[0]!.split(";")[0]!;
  return finishSignIn(new Request(`http://warg.test/auth/callback?code=c1&state=${state ?? sent}`, { headers: { Cookie: cookie } }));
}
const tokenOf = (r: Response) => /warg_session=(ws_[^;]+)/.exec(cookies(r).join("\n"))?.[1];

describe("signing in through WorkOS", () => {
  it("is off until configured", async () => {
    const r = await startSignIn(new Request("http://warg.test/auth/login"));
    expect(r.headers.get("location")).toBe("/sign-in?error=unavailable");
  });

  it("sends the browser there with its callback, and a known verified person comes back signed in", async () => {
    useProvider(person({ email: "PRIYA@fieldstone.com" }));
    const out = await startSignIn(new Request("http://warg.test/auth/login"));
    expect(out.headers.get("location")).toContain(encodeURIComponent("http://warg.test/auth/callback"));
    expect(cookies(out)[0]).toMatch(/HttpOnly; SameSite=Lax/);

    const back = await signIn();
    expect(back.status).toBe(303);
    expect(back.headers.get("location")).toBe("/approvals");
    const me = await call(tokenOf(back)!, "GET", "/v1/me");
    expect(me.status).toBe(200);
    expect(((await me.json()) as { id: string }).id).toBe("usr_priya");
  });

  it("refuses a return that this browser did not start", async () => {
    useProvider(person());
    const r = await signIn("somebody-elses-state");
    expect(r.headers.get("location")).toBe("/sign-in?error=failed");
    expect(tokenOf(r)).toBeUndefined();
  });

  it("refuses an unverified email, even for someone Warg knows", async () => {
    useProvider(person({ userId: "user_b", email: "jonah@fieldstone.com", emailVerified: false }));
    const r = await signIn();
    expect(r.headers.get("location")).toBe("/sign-in?error=unverified");
    expect(tokenOf(r)).toBeUndefined();
    expect((await s.db.query("SELECT auth_user_id FROM people WHERE id = 'usr_jonah'")).rows[0]).toEqual({ auth_user_id: null });
  });

  it("gives no session to someone Warg has no record of, or when WorkOS fails", async () => {
    useProvider(person({ userId: "user_c", email: "stranger@elsewhere.com" }));
    expect((await signIn()).headers.get("location")).toBe("/sign-in?error=no_workspace");
    useProvider(new Error("WorkOS is down"));
    expect((await signIn()).headers.get("location")).toBe("/sign-in?error=failed");
  });

  it("binds a person to their WorkOS user, so the same address on a new account gets nothing", async () => {
    useProvider(person({ userId: "user_new_owner_of_the_address" }));
    const r = await signIn();
    expect(r.headers.get("location")).toBe("/sign-in?error=no_workspace");
  });

  it("will not guess between two workspaces with the same email", async () => {
    const other = await createWorkspace(s.db, "Other");
    await addPerson(s.db, s.workspace, { id: "usr_twice", name: "Twice", email: "twice@both.test" });
    await addPerson(s.db, other, { id: "usr_twice", name: "Twice", email: "twice@both.test" });
    useProvider(person({ userId: "user_twice", email: "twice@both.test" }));
    expect((await signIn()).headers.get("location")).toBe("/sign-in?error=ambiguous");
  });

  it("signing up makes a workspace with its owner; signing in does not; and it is only made once", async () => {
    useProvider(person({ userId: "user_ada", email: "ada@acme-labs.test", name: "Ada Owner" }));
    expect((await signIn()).headers.get("location")).toBe("/sign-in?error=no_workspace");
    const back = await signIn(undefined, "?intent=signup");
    expect(back.headers.get("location")).toBe("/welcome");
    const me = (await (await call(tokenOf(back)!, "GET", "/v1/me")).json()) as { name: string };
    expect(me.name).toBe("Ada Owner");
    const row = (await s.db.query("SELECT w.name, p.role FROM people p JOIN workspaces w ON w.id = p.workspace_id WHERE p.auth_user_id = 'user_ada'")).rows;
    expect(row).toEqual([{ name: "Acme Labs", role: "owner" }]);
    expect(((await (await call(tokenOf(back)!, "GET", "/v1/agents")).json()) as { data: unknown[] }).data).toEqual([]);
    expect((await signIn(undefined, "?intent=signup")).headers.get("location")).toBe("/welcome");
    expect((await s.db.query("SELECT 1 FROM people WHERE auth_user_id = 'user_ada'")).rows).toHaveLength(1);
  });

  it("onboarding names the workspace once, adds people with no authority, and only the owner can do it", async () => {
    useProvider(person({ userId: "user_noor", email: "noor@gmail.test", name: "noor" }));
    const owner = tokenOf(await signIn(undefined, "?intent=signup"))!;
    expect(await setupState(owner)).toMatchObject({ needsSetup: true, name: "" });

    const answers = { name: "Noor Haddad", title: "Finance or controller", company: "Fieldline", agents_today: "1 to 2", invites: ["Sam@Fieldline.test", "sam@fieldline.test", "priya@fieldstone.com"] };
    const done = await call(owner, "POST", "/v1/setup", answers);
    expect(done.status).toBe(200);
    expect(await done.json()).toEqual({ skipped: ["priya@fieldstone.com"] });
    expect(await setupState(owner)).toMatchObject({ needsSetup: false, name: "Noor Haddad", company: "Fieldline" });
    expect((await call(owner, "POST", "/v1/setup", { ...answers, company: "Again" })).status).toBe(403);

    const added = (await s.db.query<{ id: string; workspace_id: string; role: string }>("SELECT id, workspace_id, role FROM people WHERE email = 'sam@fieldline.test'")).rows;
    expect(added).toHaveLength(1);
    expect(added[0]!.role).toBe("member");
    expect((await s.db.query("SELECT 1 FROM authority WHERE workspace_id = $1 AND person_id = $2", [added[0]!.workspace_id, added[0]!.id])).rows).toEqual([]);

    // Back from sign-in now goes to the app, and the person added joins by their address.
    expect((await signIn()).headers.get("location")).toBe("/approvals");
    useProvider(person({ userId: "user_sam", email: "sam@fieldline.test" }));
    const sam = await signIn();
    expect(sam.headers.get("location")).toBe("/approvals");
    expect(((await (await call(tokenOf(sam)!, "GET", "/v1/me")).json()) as { id: string }).id).toBe(added[0]!.id);
  });

  it("does not send a member of an unfinished workspace through onboarding, or let them finish it", async () => {
    useProvider(person({ userId: "user_lee", email: "lee@owner.test", name: "Lee" }));
    const owner = tokenOf(await signIn(undefined, "?intent=signup"))!;
    const w = (await s.db.query<{ workspace_id: string }>("SELECT workspace_id FROM people WHERE auth_user_id = 'user_lee'")).rows[0]!.workspace_id;
    await s.db.query("INSERT INTO people (workspace_id, id, name, email, role) VALUES ($1, 'usr_m', 'Mo', 'mo@owner.test', 'member')", [w]);
    useProvider(person({ userId: "user_mo", email: "mo@owner.test" }));
    const member = await signIn();
    expect(member.headers.get("location")).toBe("/approvals");
    expect((await call(tokenOf(member)!, "POST", "/v1/setup", { name: "Mo", title: "", company: "Taken", agents_today: "", invites: [] })).status).toBe(403);
    expect(await setupState(owner)).toMatchObject({ needsSetup: true });
  });

  it("goes straight to Google or a company's SSO, and says when a domain has no SSO", async () => {
    let url = "";
    setAuthProvider({ authorizationUrl: (o) => (url = JSON.stringify(o)), exchange: async () => person(), logoutUrl: () => "", ssoOrganization: async (d) => (d === "bigco.test" ? "org_big" : null), sendCode: async () => {}, verifyCode: async () => person() });
    await startSignIn(new Request("http://warg.test/auth/login?provider=google"));
    expect(url).toContain("GoogleOAuth");
    await startSignIn(new Request("http://warg.test/auth/login?provider=sso&email=a@bigco.test"));
    expect(url).toContain("org_big");
    expect((await startSignIn(new Request("http://warg.test/auth/login?provider=sso&email=a@small.test"))).headers.get("location")).toBe("/sign-in?error=no_sso");
  });

  it("signs in with an emailed code, only from Warg's own pages, and refuses a wrong one", async () => {
    useProvider(person());
    const post = (path: string, body: object, origin = "http://warg.test") => (path.endsWith("verify") ? verifySignInCode : sendSignInCode)(new Request(`http://warg.test${path}`, { method: "POST", headers: { Origin: origin, Host: "warg.test" }, body: JSON.stringify(body) }));
    expect((await post("/auth/code", { email: "priya@fieldstone.com" }, "https://evil.test")).status).toBe(403);
    expect((await post("/auth/code", { email: "nope" })).status).toBe(400);
    expect((await post("/auth/code", { email: "priya@fieldstone.com" })).status).toBe(200);
    expect((await post("/auth/code/verify", { email: "priya@fieldstone.com", code: "000000", intent: "signin" })).status).toBe(400);
    const ok = await post("/auth/code/verify", { email: "priya@fieldstone.com", code: "123456", intent: "signin" });
    expect(ok.status).toBe(200);
    expect((await call(tokenOf(ok)!, "GET", "/v1/me")).status).toBe(200);
  });

  it("signing out ends both sessions", async () => {
    useProvider(person());
    const token = tokenOf(await signIn())!;
    const out = await signOut(new Request("http://warg.test/auth/signout", { method: "POST", headers: { Cookie: `warg_session=${token}`, Origin: "http://warg.test", Host: "warg.test" } }));
    expect(out.status).toBe(200);
    expect(((await out.json()) as { logout_url: string }).logout_url).toContain("sid=session_a");
    expect((await call(token, "GET", "/v1/me")).status).toBe(401);
  });
});
