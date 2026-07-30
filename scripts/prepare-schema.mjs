/**
 * For Vercel / production builds, swap in the PostgreSQL Prisma schema
 * before `prisma generate`. Local `yarn dev` keeps schema.prisma as SQLite.
 *
 * Usage: node scripts/prepare-schema.mjs
 * Triggered automatically by `yarn build` when VERCEL=1 or DATABASE_URL is postgres.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const root = path.join(__dirname, "..");
const sqliteSchema = path.join(root, "prisma", "schema.prisma");
const postgresSchema = path.join(root, "prisma", "schema.postgresql.prisma");

const databaseUrl = process.env.DATABASE_URL ?? "";
const usePostgres =
  process.env.VERCEL === "1" ||
  process.env.USE_POSTGRES_SCHEMA === "1" ||
  databaseUrl.startsWith("postgres");

if (!usePostgres) {
  console.log("[prepare-schema] Keeping SQLite schema (local dev).");
  process.exit(0);
}

if (!fs.existsSync(postgresSchema)) {
  console.error("[prepare-schema] Missing prisma/schema.postgresql.prisma");
  process.exit(1);
}

fs.copyFileSync(postgresSchema, sqliteSchema);
console.log("[prepare-schema] Using PostgreSQL schema for generate/build.");
