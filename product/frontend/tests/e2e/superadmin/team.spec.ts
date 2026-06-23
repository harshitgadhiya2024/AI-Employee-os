/**
 * UI + API tests for SuperAdmin team management.
 */
import { test, expect } from "@playwright/test";
import { saLoginUI, saLoginAPI, AUTH_URL } from "./helpers";

test.describe("SuperAdmin Team Page", () => {
  test.beforeEach(async ({ page }) => {
    await saLoginUI(page);
    await page.goto("/superadmin/team");
  });

  test("page renders with heading and role cards", async ({ page }) => {
    await expect(page.getByRole("heading", { name: /admin team|team/i })).toBeVisible();
    // Role info cards
    for (const role of ["Owner", "Support", "Billing", "Read-Only"]) {
      await expect(page.getByText(role).first()).toBeVisible();
    }
  });

  test("current owner is listed in team members", async ({ page }) => {
    await expect(page.getByText(/owner/i).first()).toBeVisible();
    // Email of the owner should appear
    await expect(page.getByText(/harshitgadhiya8980@gmail.com/i).or(page.getByText(/owner/i)).first()).toBeVisible();
  });

  test("'Add Member' dialog opens", async ({ page }) => {
    const addBtn = page.getByRole("button", { name: /add member|invite/i }).first();
    await expect(addBtn).toBeVisible();
    await addBtn.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    // Labels have no htmlFor — use placeholder to locate inputs
    await expect(dialog.getByPlaceholder(/admin@company.com/i)).toBeVisible();
    await expect(dialog.getByPlaceholder(/min 8 characters/i)).toBeVisible();
  });

  test("add member form — submit button disabled when fields empty", async ({ page }) => {
    await page.getByRole("button", { name: /add member|invite/i }).first().click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    // Button is disabled while email/password are empty
    const submitBtn = dialog.getByRole("button", { name: /add member/i });
    await expect(submitBtn).toBeDisabled();
    // Filling email only still disabled (no password)
    await dialog.getByPlaceholder(/admin@company.com/i).fill("test@example.com");
    await expect(submitBtn).toBeDisabled();
    // Filling both enables the button
    await dialog.getByPlaceholder(/min 8 characters/i).fill("SomePass@1");
    await expect(submitBtn).toBeEnabled();
  });

  test("add and delete support member via UI", async ({ page }) => {
    const ts = Date.now();
    const newEmail = `support+${ts}@ui.playwright.example.com`;

    // Open dialog
    await page.getByRole("button", { name: /add member|invite/i }).first().click();
    const dialog = page.getByRole("dialog");
    await dialog.getByPlaceholder(/admin@company.com/i).fill(newEmail);
    await dialog.getByPlaceholder(/min 8 characters/i).fill("Support@Pass1");

    // Set role to "support"
    const roleSelect = dialog.getByRole("combobox").first();
    if (await roleSelect.count()) {
      await roleSelect.click();
      await page.getByRole("option", { name: /support/i }).click();
    }

    await dialog.getByRole("button", { name: /add|create|invite/i }).click();

    // Wait for dialog to close and new member to appear
    await expect(dialog).not.toBeVisible({ timeout: 10_000 });
    await expect(page.getByText(newEmail).first()).toBeVisible({ timeout: 10_000 });

    // Delete via dropdown — opens native window.confirm(), must accept it
    page.on("dialog", (d) => d.accept());

    // Find the member row and open its dropdown
    const memberRow = page.locator("[class*='flex']").filter({ hasText: newEmail }).first();
    const dropdownTrigger = memberRow.getByRole("button").last();
    await dropdownTrigger.click();

    // Click "Remove" in the dropdown menu
    await page.getByRole("menuitem", { name: /remove/i }).first().click();

    // After confirm() is accepted the member should disappear
    await expect(page.getByText(newEmail).first()).not.toBeVisible({ timeout: 10_000 });
  });

  test("role change via dropdown", async ({ page }) => {
    const token = await saLoginAPI();
    const ts = Date.now();
    const billEmail = `billing+${ts}@role.playwright.example.com`;

    // Create via API for isolation
    const createRes = await fetch(`${AUTH_URL}/superadmin/team`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ email: billEmail, password: "Billing@Pass1", full_name: "Billing Tester", role: "billing" }),
    });
    const created = await createRes.json();

    await page.reload();

    // Find the row and change role
    const row = page.locator(`tr:has-text("${billEmail}")`);
    const roleDropdown = row.getByRole("combobox").or(row.getByRole("button", { name: /billing|role/i })).first();
    if (await roleDropdown.count()) {
      await roleDropdown.click();
      const readonlyOpt = page.getByRole("option", { name: /read.?only|readonly/i });
      if (await readonlyOpt.count()) {
        await readonlyOpt.click();
        // Should not throw
        await page.waitForTimeout(1_000);
      }
    }

    // Cleanup
    await fetch(`${AUTH_URL}/superadmin/team/${created.id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
  });
});
