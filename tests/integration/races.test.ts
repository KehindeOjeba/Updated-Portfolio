import { describe, expect, it } from "vitest";
import { db, makeUser } from "./helpers";
import { getActor } from "@/features/careflow/service";
import { ensureWorkspace } from "@/features/ledgerly/service";

/**
 * Regression tests for a bug found by the E2E suite: Next.js renders a layout and its
 * page concurrently, so first-visit provisioning ran twice in parallel and the second
 * insert hit a unique constraint.
 */
describe("concurrent first-visit provisioning", () => {
  it("CareFlow membership is created exactly once", async () => {
    const user = await makeUser("Racer");
    const actors = await Promise.all(Array.from({ length: 5 }, () => getActor(user)));
    expect(new Set(actors.map((a) => a.memberId)).size).toBe(1);
    expect(await db.careMember.count({ where: { userId: user.id } })).toBe(1);
  });

  it("Ledgerly workspace and default categories are created exactly once", async () => {
    const user = await makeUser("Racer");
    await Promise.all(Array.from({ length: 5 }, () => ensureWorkspace(user.id)));
    expect(await db.ledgerProfile.count({ where: { userId: user.id } })).toBe(1);
    expect(await db.ledgerCategory.count({ where: { userId: user.id } })).toBe(11);
  });
});
