import { randomUUID } from "node:crypto";
import { db } from "@/lib/db";

export { db };

export async function makeUser(name = "Test User") {
  return db.user.create({ data: { email: `${randomUUID()}@test.local`, name, passwordHash: "x" } });
}

/** ISO date (YYYY-MM-DD) `days` from today in UTC. */
export function isoInDays(days: number): string {
  return new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
}
