import { mkdirSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * The database behind one small interface, so the API does not care which it is talking to: Neon in production, and
 * an embedded Postgres (PGlite) on a laptop and in tests. Both are real Postgres, with the same SQL, triggers and row
 * level security.
 */
export type Row = Record<string, unknown>;
export type Tx = { query<T extends Row = Row>(sql: string, params?: unknown[]): Promise<{ rows: T[] }> };
export type Db = Tx & {
  transaction<T>(fn: (tx: Tx) => Promise<T>): Promise<T>;
  /** Runs a whole migration file in one transaction and notes that it ran. */
  applyMigration(name: string, sql: string): Promise<void>;
  close(): Promise<void>;
};

export class DatabaseNotConfigured extends Error {}

const MIGRATIONS = join(process.cwd(), "server/db/migrations");

/** Applies any migration not yet run, in file name order, each in its own transaction. */
export async function migrate(db: Db) {
  await db.query("CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())");
  const done = new Set((await db.query<{ name: string }>("SELECT name FROM schema_migrations")).rows.map((r) => r.name));
  const applied: string[] = [];
  for (const name of readdirSync(MIGRATIONS).filter((f) => f.endsWith(".sql")).sort()) {
    if (done.has(name)) continue;
    const sql = readFileSync(join(MIGRATIONS, name), "utf8");
    await db.applyMigration(name, sql);
    applied.push(name);
  }
  return applied;
}

const NOTE = "INSERT INTO schema_migrations (name) VALUES ($1)";

/** An embedded Postgres: in memory when `dataDir` is left out, otherwise kept on disk. */
export async function openLocal(dataDir?: string): Promise<Db> {
  const { PGlite } = await import("@electric-sql/pglite");
  if (dataDir) mkdirSync(dataDir, { recursive: true });
  const pg = new PGlite(dataDir);
  await pg.waitReady;
  return {
    query: <T extends Row>(sql: string, params?: unknown[]) => pg.query<T>(sql, params) as Promise<{ rows: T[] }>,
    transaction: async <T>(fn: (tx: Tx) => Promise<T>) => {
      // PGlite types its result as possibly undefined when a transaction is rolled back; ours rethrows instead.
      const out = await pg.transaction((tx) => fn({ query: <R extends Row>(sql: string, params?: unknown[]) => tx.query<R>(sql, params) as Promise<{ rows: R[] }> }));
      return out as T;
    },
    applyMigration: async (name, sql) => {
      await pg.transaction(async (tx) => {
        await tx.exec(sql);
        await tx.query(NOTE, [name]);
      });
    },
    close: () => pg.close(),
  };
}

/** Neon, over its serverless driver: real transactions, on a connection pool that survives between requests. */
export async function openNeon(url: string): Promise<Db> {
  const { Pool } = await import("@neondatabase/serverless");
  type Client = import("@neondatabase/serverless").PoolClient;
  // Give up on a connection before the SDK's 5-second attempt does, so a stuck database is an error it can retry or hold on.
  const pool = new Pool({ connectionString: url, connectionTimeoutMillis: 4_000 });
  // Neon closes idle connections when it sleeps. The pool replaces them; left unheard, this event would end the process.
  pool.on("error", (e: Error) => console.error("A database connection closed:", e.message));
  const run = async <T>(fn: (client: Client) => Promise<T>) => {
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const out = await fn(client);
      await client.query("COMMIT");
      return out;
    } catch (e) {
      await client.query("ROLLBACK").catch(() => undefined);
      throw e;
    } finally {
      client.release();
    }
  };
  return {
    query: async <T extends Row>(sql: string, params?: unknown[]) => ({ rows: (await pool.query(sql, params)).rows as T[] }),
    transaction: (fn) => run((client) => fn({ query: async <R extends Row>(sql: string, params?: unknown[]) => ({ rows: (await client.query(sql, params)).rows as R[] }) })),
    applyMigration: (name, sql) =>
      run(async (client) => {
        await client.query(sql);
        await client.query(NOTE, [name]);
      }),
    close: () => pool.end(),
  };
}

/* One connection per server process, kept across hot reloads in development. */
const holder = globalThis as unknown as { __wargDb?: Promise<Db> };

/**
 * The server's database. With DATABASE_URL set it is Neon. In production that URL belongs to a login with no rights but
 * warg_app's (server/README.md), so a query that forgets its filter cannot step outside row level security; migrations and admin
 * work use a separate owner URL. Without it, a laptop gets a local Postgres in `.data/`,
 * migrated on first use; a deployed server refuses to start one, because its disk does not last.
 */
export function getDb(): Promise<Db> {
  holder.__wargDb ??= (async () => {
    const url = process.env.DATABASE_URL;
    if (url) return openNeon(url);
    if (process.env.VERCEL || process.env.NODE_ENV === "production") throw new DatabaseNotConfigured("DATABASE_URL is not set.");
    const db = await openLocal(join(process.cwd(), ".data/pglite"));
    await migrate(db);
    return db;
  })().catch((e) => {
    holder.__wargDb = undefined;
    throw e;
  });
  return holder.__wargDb;
}

/** Points the server at a given database. Tests use this. */
export function setDb(db: Db) {
  holder.__wargDb = Promise.resolve(db);
}
