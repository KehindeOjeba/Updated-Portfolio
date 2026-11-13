import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import type { TestProject } from "vitest/node";

/**
 * Boots a throwaway in-memory Postgres (PGlite) on a free port, applies the real
 * migration SQL from prisma/migrations, and points DATABASE_URL at it. Every test
 * run starts from an empty, fully-migrated database.
 */
let server: PGLiteSocketServer | undefined;
let db: PGlite | undefined;

export async function setup(project: TestProject) {
  // Point at a real Postgres (e.g. a CI service container) to exercise true concurrency.
  // That database must already be migrated: DATABASE_URL=$TEST_DATABASE_URL npx prisma migrate deploy
  if (process.env.TEST_DATABASE_URL) {
    project.provide("databaseUrl", process.env.TEST_DATABASE_URL);
    return;
  }
  db = await PGlite.create();
  const dir = path.resolve("prisma/migrations");
  for (const m of readdirSync(dir).filter((d) => !d.endsWith(".toml")).sort()) {
    await db.exec(readFileSync(path.join(dir, m, "migration.sql"), "utf8"));
  }
  const port = 55000 + Math.floor(Math.random() * 5000);
  server = new PGLiteSocketServer({ db, port, host: "127.0.0.1", maxConnections: 20 });
  await server.start();
  const url = `postgresql://postgres:postgres@127.0.0.1:${port}/postgres?sslmode=disable`;
  process.env.DATABASE_URL = url;
  project.provide("databaseUrl", url);
}

export async function teardown() {
  await server?.stop();
  await db?.close();
}

declare module "vitest" {
  export interface ProvidedContext {
    databaseUrl: string;
  }
}
