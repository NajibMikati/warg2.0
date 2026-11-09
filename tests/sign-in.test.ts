import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { addPerson, createWorkspace } from "@/server/admin";
import { finishSignIn, setAuthProvider, signOut, startSignIn, type AuthProvider } from "@/server/api/session-routes";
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
  });

const cookies = (r: Response) => r.headers.getSetCookie();
/** Leaves for the provider and comes back, as a browser would. */
async function signIn(state?: string) {
  const out = await startSignIn(new Request("http://warg.test/auth/login"));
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

  it("signing out ends both sessions", async () => {
    useProvider(person());
    const token = tokenOf(await signIn())!;
    const out = await signOut(new Request("http://warg.test/auth/signout", { method: "POST", headers: { Cookie: `warg_session=${token}`, Origin: "http://warg.test", Host: "warg.test" } }));
    expect(out.status).toBe(200);
    expect(((await out.json()) as { logout_url: string }).logout_url).toContain("sid=session_a");
    expect((await call(token, "GET", "/v1/me")).status).toBe(401);
  });
});
