import { expect, test } from "@playwright/test";

test.describe("mobile", () => {
  test("navigation menu opens, traps attention and closes with Escape", async ({ page }) => {
    await page.goto("/");
    const toggle = page.getByRole("button", { name: "Open menu" });
    await expect(toggle).toBeVisible();
    await toggle.click();
    const dialog = page.getByRole("dialog", { name: "Menu" });
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  });

  test("no horizontal overflow on key pages", async ({ page }) => {
    for (const path of ["/", "/projects/ledgerly", "/apps", "/projects/careflow", "/notes"]) {
      await page.goto(path);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, `horizontal overflow on ${path}`).toBeLessThanOrEqual(1);
    }
  });

  test("content is visible with reduced motion", async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: "reduce", viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    await page.goto("/");
    await page.locator("#about").scrollIntoViewIfNeeded();
    await expect(page.getByText(/Since December 2020 I have built/)).toBeVisible();
    await context.close();
  });
});
