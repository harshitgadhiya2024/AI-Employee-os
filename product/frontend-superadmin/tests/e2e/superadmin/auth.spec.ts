/**
 * UI tests for SuperAdmin auth: login page, validation, middleware protection.
 */
import { test, expect } from "@playwright/test";
import { SA_EMAIL, SA_PASSWORD, saLoginUI } from "./helpers";

test.describe("SuperAdmin Auth UI", () => {
  test("unauthenticated access to /superadmin/dashboard redirects to login", async ({ page }) => {
    await page.goto("/superadmin/dashboard");
    await expect(page).toHaveURL(/\/superadmin\/login/, { timeout: 10_000 });
  });

  test("unauthenticated access to /superadmin/organizations redirects to login", async ({ page }) => {
    await page.goto("/superadmin/organizations");
    await expect(page).toHaveURL(/\/superadmin\/login/, { timeout: 10_000 });
  });

  test("login page renders correctly", async ({ page }) => {
    await page.goto("/superadmin/login");
    await expect(page.getByText(/AI Employee OS/i)).toBeVisible();
    await expect(page.getByLabel("Email")).toBeVisible();
    await expect(page.getByLabel("Password")).toBeVisible();
    await expect(page.getByRole("button", { name: /sign in/i })).toBeVisible();
  });

  test("login validation — empty fields shows errors", async ({ page }) => {
    await page.goto("/superadmin/login");
    await page.getByRole("button", { name: /sign in/i }).click();
    // Multiple validation messages may appear — just check at least one is in the DOM
    await expect(page.getByText(/invalid email/i).first()).toBeVisible();
  });

  test("login validation — invalid email format", async ({ page }) => {
    await page.goto("/superadmin/login");
    await page.getByLabel("Email").fill("not-an-email");
    await page.getByLabel("Password").fill("somepassword");
    await page.getByRole("button", { name: /sign in/i }).click();
    await expect(page.getByText(/invalid email/i).first()).toBeVisible();
  });

  test("login — wrong credentials shows error", async ({ page }) => {
    await page.goto("/superadmin/login");
    await page.getByLabel("Email").fill(SA_EMAIL);
    await page.getByLabel("Password").fill("WrongPassword123!");
    await page.getByRole("button", { name: /sign in/i }).click();
    await expect(page.getByText(/invalid credentials|unauthorized|incorrect|failed/i).first()).toBeVisible({ timeout: 10_000 });
  });

  test("login — correct credentials redirects to dashboard", async ({ page }) => {
    await saLoginUI(page);
    await expect(page).toHaveURL(/\/superadmin\/dashboard/);
    // sidebar and heading should be visible
    await expect(page.getByText(/dashboard/i).first()).toBeVisible();
  });

  test("logout clears session and redirects to login", async ({ page }) => {
    await saLoginUI(page);
    // Open user dropdown and click logout
    await page.getByRole("button", { name: /logout|sign out/i }).click()
      .catch(async () => {
        // Sidebar may have an avatar/dropdown that needs to be opened first
        const avatarOrUser = page.locator("[data-testid='sa-user-menu'], [aria-label='user menu'], button:has-text('owner')").first();
        await avatarOrUser.click();
        await page.getByRole("menuitem", { name: /logout|sign out/i }).click();
      });
    await expect(page).toHaveURL(/\/superadmin\/login/, { timeout: 10_000 });
  });
});
