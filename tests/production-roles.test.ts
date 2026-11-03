import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApiKey, createSession } from "@/server/admin";
import { sweepTimeouts } from "@/server/api/approvals";
import { submitLead } from "@/server/api/contact";
import { migrate, openLocal, setDb, type Db } from "@/server/db/client";
import { apiLoginUrl, checkApiLogin, provisionApiLogin } from "@/server/provision";
import { seedDemo } from "@/server/seed";
import { call, check } from "./helpers";

/**
 * The other tests run as a superuser, who bypasses every permission. This one runs as production does: migrations as an
 * owner who is not a superuser, as on Neon, and the API as warg_api.
 */
describe("the logins production uses", () => {
  let db: Db;
  let testKey: string;
  let session: string;
  beforeAll(async () => {
    db = await openLocal();
    await db.query("CREATE ROLE neondb_owner LOGIN CREATEROLE CREATEDB NOSUPERUSER");
    await db.query("GRANT ALL ON SCHEMA public TO neondb_owner");
    await db.query("SET ROLE neondb_owner");
    await migrate(db);
    const workspace = await seedDemo(db);
    testKey = (await createApiKey(db, workspace, "test", "Test")).key;
    session = (await createSession(db, workspace, "usr_maya", "test")).token;
    await provisionApiLogin(db);
    await db.query("SET ROLE warg_api");
    setDb(db);
  });
  afterAll(() => db.close());

  it("passes its own checks", async () => {
    const findings = await checkApiLogin(db);
    expect(findings.filter((f) => !f.ok && !/take turns/.test(f.name))).toEqual([]);
  });

  it("makes a check and records it", async () => {
    const res = await check(testKey, { agent: "agt_support", action: "refund", amount: 8600, customer: "cus_7HX2Q" }, { "Idempotency-Key": "roles-1" });
    expect(res.status).toBeLessThan(300);
    const verify = await call(testKey, "GET", "/v1/record/verify");
    expect(((await verify.json()) as { valid: boolean }).valid).toBe(true);
  });

  it("signs a person in and reads the queue", async () => {
    const res = await call(session, "GET", "/v1/queue");
    expect(res.status).toBe(200);
  });

  it("saves a contact form", async () => {
    const res = await submitLead(new Request("http://warg.test/api/contact", { method: "POST", headers: { origin: "http://warg.test", host: "warg.test" }, body: JSON.stringify({ name: "Sam", email: "sam@acme.com" }) }), undefined);
    expect(res.status).toBe(200);
  });

  it("runs the timeout sweep", async () => {
    await expect(sweepTimeouts()).resolves.toMatchObject({ skipped: expect.any(Number) });
  });

  it("gets a connection string through Neon's pooler", () => {
    const url = new URL(apiLoginUrl("postgresql://neondb_owner:secret@ep-cool-1234.us-east-2.aws.neon.tech/neondb?sslmode=require", "abc"));
    expect(url.username).toBe("warg_api");
    expect(url.password).toBe("abc");
    expect(url.hostname).toBe("ep-cool-1234-pooler.us-east-2.aws.neon.tech");
    expect(url.search).toBe("?sslmode=require");
  });
});
