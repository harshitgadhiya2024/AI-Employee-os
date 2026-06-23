/**
 * UI tests for the SuperAdmin settings page.
 */
import { test, expect } from "@playwright/test";
import { saLoginUI } from "./helpers";

test.describe("SuperAdmin Settings Page", () => {
  test.beforeEach(async ({ page }) => {
    await saLoginUI(page);
    await page.goto("/superadmin/settings");
  });

  test("page renders with heading", async ({ page }) => {
    await expect(page.getByRole("heading", { name: /settings/i }).first()).toBeVisible();
  });

  test("current session card shows logged-in admin info", async ({ page }) => {
    await expect(page.getByText(/current session|session/i).first()).toBeVisible();
    await expect(page.getByText(/owner/i).first()).toBeVisible();
  });

  test("platform config section is present", async ({ page }) => {
    await expect(
      page.getByText(/platform config|configuration|platform setting/i).first()
    ).toBeVisible();
  });

  test("API keys status section is present", async ({ page }) => {
    await expect(
      page.getByText(/api key|api status/i).first()
    ).toBeVisible();
  });

  test("security settings section is present", async ({ page }) => {
    await expect(
      page.getByText(/security/i).first()
    ).toBeVisible();
  });

  test("plan definitions section is present", async ({ page }) => {
    await expect(
      page.getByText(/plan|starter|pro|enterprise/i).first()
    ).toBeVisible();
  });

  test("save button exists (if any)", async ({ page }) => {
    const saveBtn = page.getByRole("button", { name: /save|update|apply/i }).first();
    if (await saveBtn.count()) {
      await expect(saveBtn).toBeVisible();
    }
  });
});
