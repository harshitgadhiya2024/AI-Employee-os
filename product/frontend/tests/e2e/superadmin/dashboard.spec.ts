/**
 * UI tests for the SuperAdmin dashboard page.
 */
import { test, expect } from "@playwright/test";
import { saLoginUI } from "./helpers";

test.describe("SuperAdmin Dashboard", () => {
  test.beforeEach(async ({ page }) => {
    await saLoginUI(page);
    await page.goto("/superadmin/dashboard");
  });

  test("page loads with title", async ({ page }) => {
    await expect(page).toHaveTitle(/AI Employee OS|dashboard/i);
    await expect(page.getByRole("heading", { name: /dashboard/i })).toBeVisible();
  });

  test("stats cards are visible", async ({ page }) => {
    // Expect at least 4 stat cards (Total Orgs, Total Users, Active Orgs, etc.)
    const statCards = page.locator("[class*='card'], [class*='Card']");
    await expect(statCards.first()).toBeVisible();
    const count = await statCards.count();
    expect(count).toBeGreaterThanOrEqual(4);
  });

  test("total orgs stat shows a number", async ({ page }) => {
    await expect(page.getByText(/total org/i)).toBeVisible();
    // The number next to it should be a digit
    const statValue = page.locator("text=/^\\d+$/").first();
    await expect(statValue).toBeVisible();
  });

  test("recent organizations section is present", async ({ page }) => {
    await expect(
      page.getByText(/recent org/i).or(page.getByText(/organizations/i)).first()
    ).toBeVisible();
  });

  test("platform live indicator is visible", async ({ page }) => {
    await expect(
      page.getByText(/live|online|active/i).first()
    ).toBeVisible();
  });

  test("sidebar navigation links are accessible", async ({ page }) => {
    const navItems = ["Dashboard", "Organizations", "Admin Team", "Settings"];
    for (const item of navItems) {
      await expect(page.getByRole("link", { name: item }).or(page.getByText(item)).first()).toBeVisible();
    }
  });

  test("clicking Organizations nav link navigates correctly", async ({ page }) => {
    await page.getByRole("link", { name: /organizations/i }).first().click();
    await expect(page).toHaveURL(/\/superadmin\/organizations/);
  });
});
