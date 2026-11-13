import { Prisma } from "@/generated/prisma/client";

export function isUniqueViolation(e: unknown): boolean {
  return e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002";
}

/**
 * Race-safe get-or-create. Concurrent callers (e.g. a layout and a page rendering in
 * parallel, or two tabs) may both miss the read and both attempt the insert; the
 * unique constraint lets exactly one win, and the loser simply re-reads the row.
 */
export async function getOrCreate<T>(find: () => Promise<T | null>, create: () => Promise<T>): Promise<T> {
  const existing = await find();
  if (existing) return existing;
  try {
    return await create();
  } catch (e) {
    if (!isUniqueViolation(e)) throw e;
    const winner = await find();
    if (!winner) throw e;
    return winner;
  }
}
