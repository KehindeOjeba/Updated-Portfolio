import { inject } from "vitest";

// Runs in each test worker before test files import the app modules.
const real = process.env.TEST_DATABASE_URL;
process.env.DATABASE_URL = real ?? inject("databaseUrl");
// PGlite is a single Postgres session: concurrent pool connections would interleave
// protocol messages. Serialise through one connection unless testing real Postgres.
if (!real) process.env.DATABASE_POOL_MAX = "1";
