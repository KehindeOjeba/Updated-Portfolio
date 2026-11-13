import { defineConfig } from "prisma/config";

// Prisma 7 no longer auto-loads .env; Node's built-in loader avoids a dotenv dependency.
try {
  process.loadEnvFile();
} catch {
  // No .env file present (e.g. CI / hosting platform injects env vars directly).
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: process.env.DATABASE_URL ?? "",
  },
});
