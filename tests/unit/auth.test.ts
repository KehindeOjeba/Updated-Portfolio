import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { safeNextPath, signupSchema } from "@/lib/auth/schemas";
import { hashToken, generateSessionToken } from "@/lib/auth/tokens";

describe("auth primitives", () => {
  it("hashes and verifies passwords with unique salts", async () => {
    const a = await hashPassword("correct horse 1");
    const b = await hashPassword("correct horse 1");
    expect(a).not.toBe(b);
    expect(await verifyPassword("correct horse 1", a)).toBe(true);
    expect(await verifyPassword("wrong", a)).toBe(false);
    expect(await verifyPassword("x", "garbage")).toBe(false);
  });
  it("generates high-entropy tokens and stable hashes", () => {
    const t = generateSessionToken();
    expect(t.length).toBeGreaterThanOrEqual(43);
    expect(hashToken(t)).toBe(hashToken(t));
    expect(hashToken(t)).not.toBe(t);
  });
  it("blocks open redirects", () => {
    expect(safeNextPath("/apps/ledgerly")).toBe("/apps/ledgerly");
    expect(safeNextPath("//evil.com")).toBe("/apps");
    expect(safeNextPath("https://evil.com")).toBe("/apps");
    expect(safeNextPath("/\\evil.com")).toBe("/apps");
  });
  it("enforces password policy", () => {
    expect(signupSchema.safeParse({ name: "Al", email: "a@b.co", password: "short1" }).success).toBe(false);
    expect(signupSchema.safeParse({ name: "Al", email: "a@b.co", password: "longenoughpassword" }).success).toBe(false);
    expect(signupSchema.safeParse({ name: "Al", email: "A@B.co", password: "longenough1" }).data?.email).toBe("a@b.co");
  });
});
