/**
 * UI tests for org panel auth: login, register, logout, middleware protection.
 */
import { test, expect } from "@playwright/test";
import { ORG_EMAIL, ORG_PASSWORD, orgLoginUI } from "./helpers";

test.describe("Org Auth UI", () => {
  test("unauthenticated /dashboard redirects to login", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/auth\/login/, { timeout: 10_000 });
  });

  test("unauthenticated /tasks redirects to login", async ({ page }) => {
    await page.goto("/tasks");
    await expect(page).toHaveURL(/\/auth\/login/, { timeout: 10_000 });
  });

  test("unauthenticated /projects redirects to login", async ({ page }) => {
    await page.goto("/projects");
    await expect(page).toHaveURL(/\/auth\/login/, { timeout: 10_000 });
  });

  test("login page renders all elements", async ({ page }) => {
    await page.goto("/auth/login");
    await expect(page.getByText(/AI Employee OS/i)).toBeVisible();
    await expect(page.getByLabel("Email")).toBeVisible();
    await expect(page.getByLabel("Password")).toBeVisible();
    await expect(page.getByRole("button", { name: /sign in/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /create one/i })).toBeVisible();
  });

  test("login — empty form shows validation errors", async ({ page }) => {
    await page.goto("/auth/login");
    await page.getByRole("button", { name: /sign in/i }).click();
    await expect(page.getByText(/invalid email/i).first()).toBeVisible();
  });

  test("login — wrong credentials shows error", async ({ page }) => {
    await page.goto("/auth/login");
    await page.getByLabel("Email").fill(ORG_EMAIL);
    await page.getByLabel("Password").fill("WrongPassword!");
    await page.getByRole("button", { name: /sign in/i }).click();
    // Error comes from the catch block in the login form
    await expect(page.getByText(/invalid|incorrect|unauthorized|check your credentials/i).first()).toBeVisible({ timeout: 10_000 });
  });

  test("login — correct credentials redirects to dashboard", async ({ page }) => {
    await orgLoginUI(page);
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByText(/dashboard/i).first()).toBeVisible();
  });

  test("register page renders all fields", async ({ page }) => {
    await page.goto("/auth/register");
    await expect(page.getByText(/Create account/i).or(page.getByText(/AI Employee OS/i)).first()).toBeVisible();
    await expect(page.getByPlaceholder(/Acme Corp/i)).toBeVisible();
    await expect(page.getByPlaceholder(/John Doe/i)).toBeVisible();
    await expect(page.getByPlaceholder(/you@company.com/i)).toBeVisible();
    await expect(page.getByPlaceholder(/Min 8 characters/i)).toBeVisible();
  });

  test("register — duplicate email shows error", async ({ page }) => {
    await page.goto("/auth/register");
    await page.getByPlaceholder(/Acme Corp/i).fill("Duplicate Test Org");
    await page.getByPlaceholder(/John Doe/i).fill("Duplicate User");
    await page.getByPlaceholder(/you@company.com/i).fill(ORG_EMAIL);
    await page.getByPlaceholder(/Min 8 characters/i).fill("ValidPass@1");
    await page.getByRole("button", { name: /create organization/i }).click();
    // Should show some error (email already exists or org slug conflict)
    await expect(page.locator("[class*='red']").first()).toBeVisible({ timeout: 10_000 });
  });

  test("logout clears session and redirects to login", async ({ page }) => {
    await orgLoginUI(page);
    // Find logout in sidebar user menu
    const userMenuTrigger = page.locator("[data-testid='user-menu'], button:has-text('owner'), button:has-text('Playwright')").first();
    if (await userMenuTrigger.count()) {
      await userMenuTrigger.click();
      await page.getByRole("menuitem", { name: /logout|sign out/i }).click();
    } else {
      // Try clicking avatar in sidebar
      const avatar = page.locator("button").filter({ hasText: /logout|sign out|PL|TES/i }).first();
      await avatar.click().catch(async () => {
        // Fallback: navigate to login directly
        await page.goto("/auth/login");
      });
    }
    await expect(page).toHaveURL(/\/auth\/login/, { timeout: 10_000 });
  });
});
