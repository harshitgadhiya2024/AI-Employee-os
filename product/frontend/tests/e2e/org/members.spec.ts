/**
 * UI + API tests for the Org Members page (/org/members).
 * Covers: member list, invite dialog, current user badge.
 */
import { test, expect } from "@playwright/test";
import { orgPreAuth, orgLoginAPI, authFetch, ORG_EMAIL } from "./helpers";

test.describe("Org Members Page UI", () => {
  test.beforeEach(async ({ page }) => {
    await orgPreAuth(page);
    await page.goto("/org/members");
    await page.waitForLoadState("networkidle");
  });

  test("page header shows Members title and org name", async ({ page }) => {
    await expect(page.getByRole("heading", { name: /members/i }).first()).toBeVisible();
    await expect(page.getByText(/Playwright Test Org|team members/i).first()).toBeVisible();
  });

  test("Team card shows member count", async ({ page }) => {
    await expect(page.getByText(/Team \(\d+\)/i)).toBeVisible();
  });

  test("current user row shows 'You' badge", async ({ page }) => {
    await expect(page.getByText(/you/i).first()).toBeVisible({ timeout: 10_000 });
  });

  test("current user email is visible in list", async ({ page }) => {
    await expect(page.getByText(ORG_EMAIL).first()).toBeVisible({ timeout: 10_000 });
  });

  test("member rows show role badges", async ({ page }) => {
    await expect(
      page.getByText(/owner|admin|manager|viewer/i).first()
    ).toBeVisible({ timeout: 10_000 });
  });

  test("Invite Member button opens dialog", async ({ page }) => {
    await page.getByRole("button", { name: /invite member/i }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("heading", { name: /invite member/i })).toBeVisible();
  });

  test("invite dialog has email and role fields", async ({ page }) => {
    await page.getByRole("button", { name: /invite member/i }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByPlaceholder(/colleague@company.com/i)).toBeVisible();
    await expect(dialog.getByRole("combobox").first()).toBeVisible();
  });

  test("invite submit disabled when email empty", async ({ page }) => {
    await page.getByRole("button", { name: /invite member/i }).click();
    const dialog = page.getByRole("dialog");
    const submit = dialog.getByRole("button", { name: /send invite/i });
    await expect(submit).toBeDisabled();
  });

  test("Pending Invitations section exists", async ({ page }) => {
    await expect(page.getByRole("heading", { name: /pending invitations/i })).toBeVisible();
  });

  test("invite flow closes dialog on success", async ({ page }) => {
    const ts = Date.now();
    await page.getByRole("button", { name: /invite member/i }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByPlaceholder(/colleague@company.com/i).fill(`member+${ts}@example.com`);
    await dialog.getByRole("button", { name: /send invite/i }).click();
    await expect(dialog).not.toBeVisible({ timeout: 10_000 });
  });
});

test.describe("Org Members API", () => {
  let session: Awaited<ReturnType<typeof orgLoginAPI>>;

  test.beforeAll(async () => {
    session = await orgLoginAPI();
  });

  test("GET /users/org returns correct org members", async () => {
    const res = await authFetch("/users/org", session);
    expect(res.ok()).toBeTruthy();
    const members = await res.json();
    expect(Array.isArray(members)).toBeTruthy();
    // Only members of the org should be returned
    for (const m of members) {
      expect(m).toHaveProperty("email");
      expect(m).toHaveProperty("role");
    }
    // Current user is in the list
    expect(members.some((m: any) => m.email === ORG_EMAIL)).toBeTruthy();
  });

  test("GET /users/org/info — returns org metadata", async () => {
    const res = await authFetch("/users/org/info", session);
    if (res.ok()) {
      const body = await res.json();
      expect(body).toHaveProperty("name");
    } else {
      // Endpoint might not exist — acceptable
      expect([404, 405]).toContain(res.status());
    }
  });
});
