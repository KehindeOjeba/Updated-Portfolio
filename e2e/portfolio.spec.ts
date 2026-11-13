import { expect, test } from "@playwright/test";

test.describe("portfolio", () => {
  test("home page renders every section with contact last", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Kehinde Ojeba");
    for (const name of [/Two products/, /Built where/, /A toolkit chosen/, /shipped/, /Decisions/, /Let.s build something/]) {
      await expect(page.getByRole("heading", { level: 2, name })).toBeAttached();
    }
    const ids = await page.locator("main section[id]").evaluateAll((els) => els.map((e) => e.id));
    expect(ids.at(-1)).toBe("contact");
    await expect(page.locator('script[type="application/ld+json"]')).toBeAttached();
  });

  test("project page, case study and notes are navigable", async ({ page }) => {
    await page.goto("/projects/careflow");
    await expect(page.getByRole("heading", { level: 1, name: "CareFlow" })).toBeVisible();
    await page.getByRole("link", { name: "Read the case study" }).click();
    await expect(page).toHaveURL(/\/projects\/careflow\/case-study/);
    await expect(page.getByRole("navigation", { name: "Case study contents" })).toBeVisible();
    await page.goto("/notes");
    await page.getByRole("link", { name: /Two locks on the same door/ }).click();
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Two locks");
  });

  test("client-side navigation away from the pinned work reel does not crash", async ({ page }) => {
    // Regression: ScrollTrigger's pin re-parents the section; without a React-owned
    // wrapper, leaving the page threw "removeChild … not a child of this node".
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("/");
    await page.mouse.wheel(0, 1500);
    const nav = page.getByRole("navigation", { name: "Primary" });
    await nav.getByRole("link", { name: /Notes/ }).click();
    await expect(page.getByRole("heading", { level: 1, name: /Notes/ })).toBeVisible();
    await page.goBack();
    await page.getByRole("link", { name: "View project" }).first().click();
    await expect(page).toHaveURL(/\/projects\//);
    await expect(page.getByRole("heading", { level: 1 })).not.toHaveText(/unexpected error/i);
    expect(errors.filter((m) => /removeChild|insertBefore/.test(m))).toEqual([]);
  });

  test("contact form validates and submits", async ({ page }) => {
    await page.goto("/#contact");
    const form = page.locator("#contact form");
    await form.getByRole("button", { name: "Send message" }).click();
    await expect(form.getByRole("alert").first()).toBeVisible();
    await form.getByLabel("Name").fill("E2E Tester");
    await form.getByLabel("Email").fill("e2e@example.com");
    await form.getByLabel("Message").fill("This is an automated end-to-end test message.");
    await form.getByRole("button", { name: "Send message" }).click();
    await expect(form.getByRole("status")).toContainText("received");
  });

  test("SEO endpoints respond", async ({ request }) => {
    expect((await request.get("/sitemap.xml")).ok()).toBe(true);
    expect(await (await request.get("/robots.txt")).text()).toContain("Sitemap");
    expect((await request.get("/opengraph-image")).headers()["content-type"]).toContain("image/png");
  });

  test("unknown routes show the 404 page", async ({ page }) => {
    const res = await page.goto("/does-not-exist");
    expect(res?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: /Lost/ })).toBeVisible();
  });
});
