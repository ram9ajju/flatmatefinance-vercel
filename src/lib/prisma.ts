import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../generated/prisma/client";
import { Pool } from "pg";

/**
 * Singleton Prisma client (lazy).
 *
 * Prisma v7 requires a driver adapter:
 * - SQLite (`file:...`) for local `yarn dev`
 * - PostgreSQL (`postgresql://...`) for Neon / Vercel production
 *
 * Initialisation is deferred so `next build` does not require a live database.
 */
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  pgPool: Pool | undefined;
};

function isSqliteUrl(url: string): boolean {
  return url.startsWith("file:");
}

export function isPrismaBuildPhase(): boolean {
  return (
    process.env.SKIP_PRISMA_CONNECT === "true" ||
    process.env.NEXT_PHASE === "phase-production-build"
  );
}

function createPgPool(connectionString: string): Pool {
  // Neon and most hosted Postgres require TLS. Strip sslmode from the URL
  // and pass ssl explicitly for node-pg.
  let url = connectionString;
  try {
    const parsed = new URL(connectionString);
    parsed.searchParams.delete("sslmode");
    url = parsed.toString();
  } catch {
    url = connectionString
      .replace(/([?&])sslmode=[^&]*/g, "")
      .replace(/\?&/, "?")
      .replace(/\?$/, "");
  }

  const needsSsl =
    /neon\.tech|supabase\.co|vercel-storage|sslmode=require/i.test(
      connectionString,
    ) || process.env.NODE_ENV === "production";

  return new Pool({
    connectionString: url,
    ssl: needsSsl ? { rejectUnauthorized: false } : undefined,
    // Serverless: one connection per warm instance; avoid exhausting Neon limits.
    max: process.env.VERCEL ? 1 : 10,
    idleTimeoutMillis: 20_000,
    connectionTimeoutMillis: 10_000,
  });
}

function getPgPool(connectionString: string): Pool {
  if (globalForPrisma.pgPool) {
    return globalForPrisma.pgPool;
  }
  const pool = createPgPool(connectionString);
  globalForPrisma.pgPool = pool;
  return pool;
}

function createPrismaClient(): PrismaClient {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not set");
  }

  if (isSqliteUrl(url)) {
    // Local-only dependency. We avoid a top-level import so Vercel production
    // builds can skip installing the native sqlite package entirely. Use an
    // eval-wrapped require so webpack does not statically resolve the module.
    const runtimeRequire = eval("require") as NodeRequire;
    const { PrismaBetterSqlite3 } = runtimeRequire("@prisma/adapter-better-sqlite3") as {
      PrismaBetterSqlite3: new (args: { url: string }) => object;
    };
    const sqliteUrl = url.startsWith("file:") ? url.slice("file:".length) : url;
    const adapter = new PrismaBetterSqlite3({ url: sqliteUrl });
    return new PrismaClient({
      adapter,
      log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
      // Local-only sqlite path; Prisma v7 adapter union types don't play nicely with dynamic require.
    } as ConstructorParameters<typeof PrismaClient>[0]);
  }

  const pool = getPgPool(url);
  const adapter = new PrismaPg(pool);
  return new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });
}

function getPrismaClient(): PrismaClient {
  if (globalForPrisma.prisma) {
    return globalForPrisma.prisma;
  }

  const client = createPrismaClient();
  globalForPrisma.prisma = client;
  return client;
}

export const prisma = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    if (prop === "then") {
      return undefined;
    }

    const client = getPrismaClient();
    const value = Reflect.get(client, prop, client) as unknown;

    if (typeof value === "function") {
      return (value as (...args: unknown[]) => unknown).bind(client);
    }

    return value;
  },
});
