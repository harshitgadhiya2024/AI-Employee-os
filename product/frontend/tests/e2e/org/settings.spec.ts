/**
 * UI tests for Org Settings (/org/settings) and Admin Settings (/admin/settings).
 * Covers: profile card, plan card, save button, security section.
 */
import { test, expect } from "@playwright/test";
import { orgPreAuth } from "./helpers";

test.describe("Org Settings Page", () => {
  test.beforeEach(async ({ page }) => {
    await orgPreAuth(page);
    await page.goto("/org/settings");
    await page.waitForLoadState("networkidle");
  });

  test("page header renders", async ({ page }) => {
    await expect(page.getByRole("heading", { name: /organization settings/i }).first()).toBeVisible();
  });

  test("Organization Profile card is visible", async ({ page }) => {
    await expect(page.getByText(/Organization Profile/i).first()).toBeVisible();
    await expect(page.getByText(/Organization Name/i).first()).toBeVisible();
  });

  test("org name field shows current org name", async ({ page }) => {
    // Find the input inside the container that has the "Organization Name" label.
    // (The first input on the page is the header search bar, not this field.)
    const container = page.locator("div.space-y-2").filter({ hasText: "Organization Name" }).first();
    const input = container.locator("input").first();
    await expect(input).toBeVisible({ timeout: 10_000 });
    await expect(input).toHaveValue(/Playwright/i, { timeout: 10_000 });
  });

  test("Organization ID field is read-only", async ({ page }) => {
    await expect(page.getByText(/Organization ID/i).first()).toBeVisible();
    await expect(page.getByText(/Read-only/i).or(page.getByText(/read.only/i)).first()).toBeVisible();
  });

  test("Current Plan card is visible", async ({ page }) => {
    await expect(page.getByText(/Current Plan/i).first()).toBeVisible();
    await expect(page.getByText(/Pro Plan|Starter|Enterprise/i).first()).toBeVisible();
  });

  test("Save Changes button works", async ({ page }) => {
    const saveBtn = page.getByRole("button", { name: /save changes/i });
    await expect(saveBtn).toBeVisible();
    await saveBtn.click();
    // Toast or button state change
    await expect(
      page.getByText(/organization updated|saved/i).or(saveBtn.filter({ has: page.getByText(/saving/i) })).first()
    ).toBeVisible({ timeout: 5_000 });
  });

  test("Danger zone section is visible", async ({ page }) => {
    await expect(page.getByText(/danger zone/i).first()).toBeVisible();
  });
});

test.describe("Admin Settings Page", () => {
  test.beforeEach(async ({ page }) => {
    await orgPreAuth(page);
    await page.goto("/admin/settings");
    await page.waitForLoadState("networkidle");
  });

  test("settings page renders", async ({ page }) => {
    await expect(
      page.getByRole("heading", { name: /settings/i }).first()
    ).toBeVisible();
  });
});

test.describe("Admin Security Page", () => {
  test.beforeEach(async ({ page }) => {
    await orgPreAuth(page);
    await page.goto("/admin/security");
    await page.waitForLoadState("networkidle");
  });

  test("security page renders with heading", async ({ page }) => {
    await expect(
      page.getByRole("heading", { name: /security/i }).first()
    ).toBeVisible();
  });
});
