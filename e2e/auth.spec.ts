import { expect, test } from "@playwright/test";
import { logout, unique } from "./helpers";

test.describe("authentication & authorization", () => {
  test("protected apps redirect to sign-in and return afterwards", async ({ page }) => {
    await page.goto("/apps/ledgerly");
    await expect(page).toHaveURL(/\/login\?next=%2Fapps%2Fledgerly/);
    await page.getByLabel("Email").fill("ledgerly.demo@example.com");
    await page.getByLabel("Password").fill("demo-account-2026");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/\/apps\/ledgerly$/);
    await logout(page);
  });

  test("wrong password shows a generic error", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill("ledgerly.demo@example.com");
    await page.getByLabel("Password").fill("wrong-password-1");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByRole("main").getByRole("alert")).toContainText("Incorrect email or password");
  });

  test("sign up enforces the password policy, then creates an account", async ({ page }) => {
    await page.goto("/signup?next=/apps/careflow");
    await page.getByLabel("Name").fill("New Person");
    await page.getByLabel("Email").fill(`new-${unique()}@example.com`);
    await page.getByLabel("Password").fill("short");
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page.getByRole("main").getByRole("alert").first()).toContainText(/at least 10/);
    // Values survive the failed submission (React 19 resets uncontrolled fields after actions).
    await expect(page.getByLabel("Name")).toHaveValue("New Person");
    await page.getByLabel("Password").fill("longer-password-42");
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page).toHaveURL(/\/apps\/careflow$/);
    // New accounts are patients: no availability page in their navigation.
    await expect(page.getByRole("link", { name: "Book appointment" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Availability" })).toHaveCount(0);
    await page.goto("/apps/careflow/availability");
    await expect(page).toHaveURL(/\/apps\/careflow$/);
    await logout(page);
  });

  test("the session cookie is httpOnly", async ({ page, context }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill("ledgerly.demo@example.com");
    await page.getByLabel("Password").fill("demo-account-2026");
    await page.getByRole("button", { name: "Sign in" }).click();
    await page.waitForURL(/\/apps/);
    const cookie = (await context.cookies()).find((c) => c.name === "kp_session");
    expect(cookie?.httpOnly).toBe(true);
    expect(cookie?.sameSite).toBe("Lax");
    expect(await page.evaluate(() => document.cookie)).not.toContain("kp_session");
    await logout(page);
  });

  test("repeated failed sign-ins are rate limited", async ({ page }) => {
    const email = `nobody-${unique()}@example.com`;
    await page.goto("/login");
    for (let i = 0; i < 9; i++) {
      await page.getByLabel("Email").fill(email);
      await page.getByLabel("Password").fill("wrong-password-1");
      await page.getByRole("button", { name: "Sign in" }).click();
      await expect(page.getByRole("main").getByRole("alert").first()).toBeVisible();
      await expect(page.getByRole("button", { name: "Sign in" })).toBeEnabled();
    }
    await expect(page.getByRole("main").getByRole("alert").first()).toContainText("Too many attempts");
  });

  test("data exports require a session", async ({ request }) => {
    const res = await request.get("/apps/ledgerly/transactions/export");
    expect(res.status()).toBe(401);
  });
});
