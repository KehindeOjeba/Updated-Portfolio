import { execSync } from "node:child_process";
import pg from "pg";

/**
 * Deterministic starting state for every E2E run: re-seed demo data and clear the
 * Postgres-backed rate limiter (repeated runs would otherwise — correctly — trip it).
 */
export default async function globalSetup() {
  try {
    process.loadEnvFile();
  } catch {
    /* env injected externally */
  }
  execSync("npx prisma db seed", { stdio: "inherit" });
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  await client.query('DELETE FROM "RateLimit"');
  await client.end();
}
