/**
 * Warg's command line, for running the backend until the dashboard can.
 *
 *   npm run warg -- setup [--rotate]     With the owner's DATABASE_URL: migrate, create the API's login, print its URL.
 *                                        With WARG_API_PASSWORD set, as in the Database workflow (server/README.md): use that
 *                                        password and print no secret, because the output is a log others can read.
 *   npm run warg -- check                With the API's DATABASE_URL: prove that login is as limited as it should be.
 *   npm run warg -- migrate              Apply database migrations.
 *   npm run warg -- seed                 Create the demo company, and print test and live keys.
 *   npm run warg -- key <workspace> <test|live> <name> [--manage-keys]   The flag adds the keys:write scope.
 *   npm run warg -- revoke <key id>
 *   npm run warg -- verify <workspace> <test|live>
 *   npm run warg -- mint-key <test|live> On your laptop, touching no database: makes a key, and prints it with the hash to send.
 *   npm run warg -- first-workspace      With the owner's DATABASE_URL, in the Database workflow: see "The first workspace"
 *                                        in server/README.md. Reads WARG_FIRST_* from the environment.
 *   npm run warg -- agent <workspace> <agent id> <name> <vendor>   In the Database workflow, like first-workspace.
 *   npm run warg -- register-key <workspace> <test|live> <name> <hash> <hint> <agent|manager>   Likewise. A manager can also change limits and manage keys.
 *   npm run warg -- leads                What people sent through the contact form.
 *   npm run warg -- session <workspace> <person> <test|live>   Sign a person in, until WorkOS is connected.
 *
 * Uses DATABASE_URL if set, otherwise the local database in .data/. Stop `npm run dev` first when using the local one:
 * the embedded Postgres takes one process at a time.
 */
import { addAgent, createApiKey, createFirstWorkspace, createSession, registerApiKey, revokeApiKey } from "@/server/admin";
import { AGENT_SCOPES, asCaller, DEFAULT_SCOPES, mintKey, type Mode } from "@/server/api/auth";
import { verifyRecord } from "@/server/api/ledger";
import { getDb, migrate, openNeon, type Db } from "@/server/db/client";
import { API_LOGIN, apiLoginExists, apiLoginUrl, checkApiLogin, provisionApiLogin } from "@/server/provision";
import { seedDemo } from "@/server/seed";

async function runChecks(db: Db) {
  const findings = await checkApiLogin(db);
  for (const f of findings) console.log(`${f.ok ? "ok  " : "FAIL"} ${f.name}${f.detail ? ` (${f.detail})` : ""}`);
  if (findings.some((f) => !f.ok)) throw new Error("A check failed. Do not put this database in front of customers yet.");
}

async function main() {
  // Before anything opens a database: this one must work with none, and print only to the person running it.
  if (process.argv[2] === "mint-key") {
    const mode = process.argv[3];
    if (mode !== "test" && mode !== "live") throw new Error("Usage: mint-key <test|live>");
    if (process.env.CI) throw new Error("A key made here would be printed into a log. Run this on your own computer.");
    const { key, hash, hint } = mintKey(mode);
    console.log(`Key, for your password manager. Shown once, and Warg never sees it:\n  ${key}\n\nFor the Database workflow:\n  hash ${hash}\n  hint ${hint}`);
    return;
  }
  const [command, ...args] = process.argv.slice(2);
  const db = await getDb();
  switch (command) {
    case "setup": {
      const ownerUrl = process.env.DATABASE_URL;
      if (!ownerUrl) throw new Error("Set DATABASE_URL to the owner's connection string, from the Neon dashboard.");
      const chosen = process.env.WARG_API_PASSWORD || undefined;
      // Below this, setup prints a connection string with a password in it. A CI log must never hold that.
      if (!chosen && process.env.CI) throw new Error("Set the WARG_API_PASSWORD secret first. See server/README.md.");
      const applied = await migrate(db);
      console.log(applied.length ? `Applied ${applied.join(", ")}` : "Migrations already up to date.");
      if (chosen) {
        const api = await openNeon(apiLoginUrl(ownerUrl, await provisionApiLogin(db, chosen)));
        await runChecks(api);
        await api.close();
        console.log(`\n${API_LOGIN} has the password in WARG_API_PASSWORD. See "Deploying to Neon" in server/README.md for Vercel's DATABASE_URL.`);
        break;
      }
      if ((await apiLoginExists(db)) && !args.includes("--rotate")) {
        console.log(`${API_LOGIN} already exists. Pass --rotate for a new password, then update DATABASE_URL in Vercel.`);
        break;
      }
      const url = apiLoginUrl(ownerUrl, await provisionApiLogin(db));
      const api = await openNeon(url);
      await runChecks(api);
      await api.close();
      console.log(`\nIn Vercel, set DATABASE_URL to this, for Production. It is shown once:\n\n${url}\n`);
      break;
    }
    case "check": {
      const chosen = process.env.WARG_API_PASSWORD;
      if (chosen && process.env.DATABASE_URL) {
        // Started by the workflow, which holds the owner's URL. The checks must run as the API's login.
        const api = await openNeon(apiLoginUrl(process.env.DATABASE_URL, chosen));
        await runChecks(api);
        await api.close();
      } else await runChecks(db);
      break;
    }
    case "migrate": {
      const applied = await migrate(db);
      console.log(applied.length ? `Applied ${applied.join(", ")}` : "Already up to date.");
      break;
    }
    case "seed": {
      if (process.env.DATABASE_URL && !args.includes("--force")) throw new Error("This is the demo company and DATABASE_URL is set. Pass --force if you mean it.");
      const id = await seedDemo(db);
      const test = await createApiKey(db, id, "test", "Local test key");
      const live = await createApiKey(db, id, "live", "Local live key");
      console.log(`Workspace ${id}\n\nTest key: ${test.key}\nLive key: ${live.key}\n\nThese are shown once.`);
      break;
    }
    case "key": {
      if (process.env.CI) throw new Error("This prints a key, and a log must never hold one. Use mint-key and register-key.");
      const manage = args.includes("--manage-keys");
      const [workspace, mode, ...name] = args.filter((a) => a !== "--manage-keys");
      if (!workspace || (mode !== "test" && mode !== "live")) throw new Error("Usage: key <workspace> <test|live> <name> [--manage-keys]");
      console.log((await createApiKey(db, workspace, mode, name.join(" ") || "Unnamed key", manage ? [...DEFAULT_SCOPES, "keys:write"] : DEFAULT_SCOPES)).key);
      break;
    }
    case "revoke": {
      const [id] = args;
      if (!id) throw new Error("Usage: revoke <key id>");
      await revokeApiKey(db, id);
      console.log(`Revoked ${id}.`);
      break;
    }
    case "first-workspace": {
      const e = process.env;
      const keys: { mode: Mode; hash: string; hint: string }[] = [{ mode: "live", hash: e.WARG_FIRST_LIVE_HASH ?? "", hint: e.WARG_FIRST_LIVE_HINT ?? "" }];
      if (e.WARG_FIRST_TEST_HASH) keys.push({ mode: "test", hash: e.WARG_FIRST_TEST_HASH, hint: e.WARG_FIRST_TEST_HINT ?? "" });
      const id = await createFirstWorkspace(db, { name: e.WARG_FIRST_NAME ?? "", ownerName: e.WARG_FIRST_OWNER ?? "", ownerEmail: e.WARG_FIRST_EMAIL ?? "", keys });
      console.log(`Created workspace ${id} with ${keys.length} ${keys.length === 1 ? "key" : "keys"}.`);
      break;
    }
    case "agent": {
      const [workspace, id, name, vendor] = args;
      if (!workspace || !id || !name || !vendor) throw new Error("Usage: agent <workspace> <agent id> <name> <vendor>");
      await addAgent(db, workspace, { id, name, vendor });
      console.log(`Added agent ${id}.`);
      break;
    }
    case "register-key": {
      const [workspace, mode, name, hash, hint, kind] = args;
      if (!workspace || (mode !== "test" && mode !== "live") || !name || !hash || !hint || (kind !== "agent" && kind !== "manager")) throw new Error("Usage: register-key <workspace> <test|live> <name> <hash> <hint> <agent|manager>");
      console.log(`Registered key ${await registerApiKey(db, workspace, mode, name, hash, hint, kind === "manager" ? [...DEFAULT_SCOPES, "keys:write"] : AGENT_SCOPES)}.`);
      break;
    }
    case "leads": {
      console.table((await db.query("SELECT created_at, name, email, company, agents, source, message FROM leads ORDER BY created_at DESC LIMIT 100")).rows);
      break;
    }
    case "session": {
      const [workspace, person, mode] = args;
      if (!workspace || !person || (mode !== "test" && mode !== "live")) throw new Error("Usage: session <workspace> <person> <test|live>");
      console.log((await createSession(db, workspace, person, mode)).token);
      break;
    }
    case "verify": {
      const [workspace, mode] = args;
      if (!workspace || (mode !== "test" && mode !== "live")) throw new Error("Usage: verify <workspace> <test|live>");
      console.log(await asCaller(db, { workspaceId: workspace, mode: mode as Mode }, (tx) => verifyRecord(tx, { workspaceId: workspace, mode: mode as Mode })));
      break;
    }
    default:
      throw new Error("Commands: setup, check, migrate, seed, key, revoke, mint-key, first-workspace, agent, register-key, leads, session, verify. See the top of scripts/warg.ts.");
  }
  await db.close();
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
