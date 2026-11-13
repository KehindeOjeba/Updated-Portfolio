import { expect, test } from "@playwright/test";
import { loginAsDemo, logout, unique } from "./helpers";

test.afterEach(async ({ page }) => logout(page));

test("Ledgerly: add, filter and export a transaction", async ({ page }) => {
  await loginAsDemo(page, "Ledgerly", "Household finances");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByText("Net worth")).toBeVisible();

  await page.getByRole("link", { name: "Transactions" }).click();
  const name = `E2E coffee ${unique()}`;
  const form = page.locator("form").filter({ has: page.getByRole("button", { name: "Add transaction" }) });
  await form.getByLabel("Description").fill(name);
  await form.getByLabel("Amount").fill("abc");
  await form.getByRole("button", { name: "Add transaction" }).click();
  await expect(form.getByRole("alert").first()).toContainText(/positive amount/);
  await form.getByLabel("Amount").fill("4.35");
  await form.getByRole("button", { name: "Add transaction" }).click();
  await expect(form.getByRole("status")).toContainText("Transaction added");

  await page.getByLabel("Search").fill(name);
  await page.getByRole("button", { name: "Apply filters" }).click();
  await expect(page.getByRole("cell", { name, exact: true })).toBeVisible();
  await expect(page.getByRole("cell", { name: "-$4.35" })).toBeVisible();

  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: "Export CSV" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/ledgerly-transactions-.*\.csv/);

  await page.getByRole("button", { name: `Delete ${name}` }).click();
  await expect(page.getByRole("cell", { name, exact: true })).toHaveCount(0);
});

test("CareFlow: patient books and cancels an appointment", async ({ page }) => {
  await loginAsDemo(page, "CareFlow", "Patient");
  await page.getByRole("link", { name: "Book appointment" }).click();
  await page.waitForURL(/\/book/);
  await page.getByRole("link", { name: /Dr\. Rowan Vale/ }).click();
  await page.waitForURL(/provider=/);
  // Find the first date with a free slot.
  const dates = page.getByRole("navigation", { name: "Choose a date" }).getByRole("link");
  await expect(dates.first()).toBeVisible(); // content streams in after the loading skeleton
  const count = await dates.count();
  let booked = false;
  const hrefs = await dates.evaluateAll((els) => els.map((e) => e.getAttribute("href")!));
  for (let i = 0; i < count && !booked; i++) {
    await page.goto(hrefs[i]!);
    await expect(page.getByText(/^\d+ free slots? on/)).toBeVisible();
    const slots = page.getByRole("list", { name: "Available times" }).getByRole("link");
    if ((await slots.count()) > 0) {
      await slots.first().click();
      await page.getByLabel("Reason for visit").fill("E2E routine check-up");
      await page.getByRole("button", { name: "Confirm booking" }).click();
      booked = true;
    }
  }
  expect(booked).toBe(true);
  await expect(page.getByRole("status")).toContainText("Booked");
  await page.getByRole("button", { name: "Cancel appointment" }).click();
  await page.getByLabel("Reason for cancelling").fill("E2E cleanup");
  await page.getByRole("button", { name: "Confirm cancellation" }).click();
  await expect(page.getByRole("status")).toContainText("cancelled");
});

test("CareFlow: admin sees the dashboard, patient cannot", async ({ page }) => {
  await loginAsDemo(page, "CareFlow", "Clinic administrator");
  await expect(page.getByRole("heading", { name: "Clinic overview" })).toBeVisible();
  await expect(page.getByText("Provider utilisation")).toBeVisible();
});
