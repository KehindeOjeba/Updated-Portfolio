import { expect, type Page } from "@playwright/test";

/** Signs in as a seeded demo persona via the one-click button on /apps. */
export async function loginAsDemo(page: Page, appName: string, personaLabel: string) {
  await page.goto("/apps");
  const card = page.locator("li").filter({ has: page.getByRole("heading", { name: appName, exact: true }) });
  await card.getByRole("button", { name: `Demo: ${personaLabel}` }).click();
  await page.waitForURL(/\/apps\/\w+/);
  await expect(page.getByRole("button", { name: "Sign out" }).first()).toBeAttached();
}

export async function logout(page: Page) {
  await page.goto("/apps");
  const btn = page.getByRole("button", { name: "Sign out" });
  if (await btn.count()) {
    await btn.first().click();
    await page.waitForURL((url) => url.pathname === "/");
  }
}

export const unique = () => Math.random().toString(36).slice(2, 8);
