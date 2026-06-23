/**
 * UI + API tests for the org dashboard page.
 * Verifies: stats cards, service health grid, AI agent cards, navigation.
 */
import { test, expect } from "@playwright/test";
import { orgPreAuth, AUTH_URL, TASK_URL } from "./helpers";

test.describe("Org Dashboard Page", () => {
  test.beforeEach(async ({ page }) => {
    await orgPreAuth(page);
    await page.goto("/dashboard");
    // Wait for the page to finish loading
    await page.waitForLoadState("networkidle");
  });

  test("page title and header are correct", async ({ page }) => {
    await expect(page.getByRole("heading", { name: /dashboard/i }).first()).toBeVisible();
    await expect(page.getByText(/AI Employee OS/i).first()).toBeVisible();
  });

  test("all 4 stats cards are rendered", async ({ page }) => {
    for (const label of ["Active Tasks", "Projects", "Completed", "Avg. Completion"]) {
      await expect(page.getByText(label).first()).toBeVisible();
    }
  });

  test("stats cards show numeric values", async ({ page }) => {
    // Values like 24, 8, 147, 2.4h
    const statValues = page.locator("[class*='font-bold'][class*='text-3xl'], [class*='text-3xl']");
    const count = await statValues.count();
    expect(count).toBeGreaterThanOrEqual(4);
  });

  test("System Health section is visible", async ({ page }) => {
    await expect(page.getByText(/System Health/i)).toBeVisible();
    await expect(page.getByText(/services online/i)).toBeVisible();
  });

  test("all 12 service health cards are rendered", async ({ page }) => {
    const serviceNames = [
      "Auth Service", "Task Service", "Execution Service", "Notification Service",
      "Slack Service", "PM Agent", "Backend Agent", "Frontend Agent",
      "QA Agent", "Security Agent", "Reviewer Agent", "Supervisor Agent",
    ];
    for (const name of serviceNames) {
      await expect(page.getByText(name).first()).toBeVisible({ timeout: 15_000 });
    }
  });

  test("service health cards show status badges after check", async ({ page }) => {
    // After the health check runs, at least some services should show online/offline
    await page.waitForTimeout(5_000); // let health checks complete
    const onlineBadges = page.getByText(/online/i);
    const offlineBadges = page.getByText(/offline/i);
    const total = (await onlineBadges.count()) + (await offlineBadges.count());
    expect(total).toBeGreaterThanOrEqual(1);
  });

  test("health percentage bar is present and shows a number", async ({ page }) => {
    const pct = page.locator("text=/\\d+%/").first();
    await expect(pct).toBeVisible({ timeout: 10_000 });
  });

  test("AI Agents section shows 6 agent cards", async ({ page }) => {
    await expect(page.getByText(/AI Agents/i).first()).toBeVisible();
    for (const agent of ["PM Agent", "Backend", "Frontend", "QA Agent", "Security", "Reviewer"]) {
      await expect(page.getByText(agent).first()).toBeVisible();
    }
  });

  test("auth-service /health endpoint responds", async ({ request }) => {
    const res = await request.get(`${AUTH_URL}/health`);
    expect(res.ok()).toBeTruthy();
    const body = await res.json();
    expect(body.status).toBe("ok");
  });

  test("task-service /health endpoint responds", async ({ request }) => {
    const res = await request.get(`${TASK_URL}/health`);
    expect(res.ok()).toBeTruthy();
    const body = await res.json();
    expect(body.status).toBe("ok");
  });

  test("sidebar navigation links are visible", async ({ page }) => {
    for (const link of ["Dashboard", "Tasks", "Projects"]) {
      await expect(page.getByRole("link", { name: new RegExp(link, "i") }).first()).toBeVisible();
    }
  });

  test("clicking Tasks nav link navigates to /tasks", async ({ page }) => {
    await page.getByRole("link", { name: /^tasks$/i }).first().click();
    await expect(page).toHaveURL(/\/tasks/);
  });

  test("clicking Projects nav link navigates to /projects", async ({ page }) => {
    await page.getByRole("link", { name: /^projects$/i }).first().click();
    await expect(page).toHaveURL(/\/projects/);
  });
});
