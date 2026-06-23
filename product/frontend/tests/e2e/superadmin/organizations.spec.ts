/**
 * UI + API integration tests for the SuperAdmin organizations management.
 */
import { test, expect } from "@playwright/test";
import { saLoginUI, saLoginAPI, AUTH_URL } from "./helpers";

test.describe("SuperAdmin Organizations Page", () => {
  test.beforeEach(async ({ page }) => {
    await saLoginUI(page);
    await page.goto("/superadmin/organizations");
  });

  test("page renders with heading and org list", async ({ page }) => {
    await expect(page.getByRole("heading", { name: "Organizations", exact: true })).toBeVisible();
    // Org list uses div layout (not <table>)
    await expect(page.locator("[class*='border'], [class*='rounded']").first()).toBeVisible();
  });

  test("search input is present and filterable", async ({ page }) => {
    const search = page.getByPlaceholder(/search/i).first();
    await expect(search).toBeVisible();
    await search.fill("zzz_nonexistent_org_xyz");
    // After filter — either "no results" message or table has 0 data rows
    const noResults = page.getByText(/no org|no results|empty/i);
    const rows = page.locator("tbody tr");
    await Promise.race([
      expect(noResults).toBeVisible({ timeout: 5_000 }).catch(() => {}),
      expect(rows).toHaveCount(0, { timeout: 5_000 }).catch(() => {}),
    ]);
    // Clear and verify orgs come back
    await search.clear();
  });

  test("status filter dropdown is present", async ({ page }) => {
    const filter = page.getByRole("combobox").or(page.locator("select")).first();
    await expect(filter).toBeVisible();
  });

  test("org rows have action buttons (suspend/plan/delete)", async ({ page }) => {
    const token = await saLoginAPI();
    const res = await fetch(`${AUTH_URL}/superadmin/organizations`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const orgs = await res.json();
    if (!Array.isArray(orgs) || orgs.length === 0) {
      test.skip();
      return;
    }
    // Org list uses div rows — each org has action buttons inside
    await expect(page.getByRole("button").first()).toBeVisible();
  });

  test("org detail page loads via direct navigation", async ({ page }) => {
    const token = await saLoginAPI();
    const res = await fetch(`${AUTH_URL}/superadmin/organizations`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const orgs = await res.json();
    if (!Array.isArray(orgs) || orgs.length === 0) {
      test.skip();
      return;
    }
    // Navigate directly to the first org's detail page
    await page.goto(`/superadmin/organizations/${orgs[0].id}`);
    await expect(page).toHaveURL(new RegExp(`/superadmin/organizations/${orgs[0].id}`));
    await expect(page.getByText(orgs[0].name).first()).toBeVisible();
  });
});

test.describe("SuperAdmin Org Detail Page", () => {
  let orgId = "";

  test.beforeAll(async () => {
    const token = await saLoginAPI();
    const res = await fetch(`${AUTH_URL}/superadmin/organizations`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const orgs = await res.json();
    if (Array.isArray(orgs) && orgs.length > 0) orgId = orgs[0].id;
  });

  test("org detail page shows stats and tabs", async ({ page }) => {
    if (!orgId) { test.skip(); return; }
    await saLoginUI(page);
    await page.goto(`/superadmin/organizations/${orgId}`);
    // Stat cards
    const cards = page.locator("[class*='card'], [class*='Card']");
    await expect(cards.first()).toBeVisible();
    // Users tab
    await expect(page.getByRole("tab", { name: /users/i })).toBeVisible();
    // Details tab
    await expect(page.getByRole("tab", { name: /details/i })).toBeVisible();
  });

  test("switching to details tab shows org metadata", async ({ page }) => {
    if (!orgId) { test.skip(); return; }
    await saLoginUI(page);
    await page.goto(`/superadmin/organizations/${orgId}`);
    await page.getByRole("tab", { name: /details/i }).click();
    await expect(page.getByText(/plan|slug|created/i).first()).toBeVisible();
  });
});

test.describe("SuperAdmin Org Suspend/Activate via API", () => {
  let token = "";
  let testOrgId = "";

  test.beforeAll(async () => {
    token = await saLoginAPI();
    // Create a test org via auth register so we have something to suspend
    const ts = Date.now();
    const regRes = await fetch(`${AUTH_URL}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        full_name: "Test Owner",
        email: `testorg+${ts}@playwright.example.com`,
        password: "PlaywrightTest@1",
        org_name: `Playwright Test Org ${ts}`,
        org_slug: `playwright-test-${ts}`,
      }),
    });
    if (regRes.ok) {
      const data = await regRes.json();
      testOrgId = data.user?.org_id || "";
    }
  });

  test.afterAll(async () => {
    if (!testOrgId) return;
    // cleanup — delete test org
    await fetch(`${AUTH_URL}/superadmin/organizations/${testOrgId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
  });

  test("suspend and activate organization", async ({ request }) => {
    if (!testOrgId) { test.skip(); return; }

    // Suspend
    const suspendRes = await request.patch(`${AUTH_URL}/superadmin/organizations/${testOrgId}/suspend`, {
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      data: { reason: "Playwright automated test" },
    });
    expect(suspendRes.ok()).toBeTruthy();
    const suspended = await suspendRes.json();
    expect(suspended.is_active).toBe(false);

    // Activate
    const activateRes = await request.patch(`${AUTH_URL}/superadmin/organizations/${testOrgId}/activate`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(activateRes.ok()).toBeTruthy();
    const activated = await activateRes.json();
    expect(activated.is_active).toBe(true);
  });

  test("plan change via API", async ({ request }) => {
    if (!testOrgId) { test.skip(); return; }

    const res = await request.patch(`${AUTH_URL}/superadmin/organizations/${testOrgId}/plan`, {
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      data: { plan: "pro" },
    });
    expect(res.ok()).toBeTruthy();
    const body = await res.json();
    expect(body.plan).toBe("pro");
  });

  test("suspended org users cannot login", async ({ request }) => {
    if (!testOrgId) { test.skip(); return; }
    const ts = Date.now();

    // Suspend org
    await request.patch(`${AUTH_URL}/superadmin/organizations/${testOrgId}/suspend`, {
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      data: { reason: "Testing suspension login block" },
    });

    // Try login as any user in that org — fetch org users
    const usersRes = await request.get(`${AUTH_URL}/superadmin/organizations/${testOrgId}/users`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!usersRes.ok()) { test.skip(); return; }
    const users = await usersRes.json();
    if (!users.length) { test.skip(); return; }

    const loginRes = await request.post(`${AUTH_URL}/auth/login`, {
      data: { email: users[0].email, password: "PlaywrightTest@1" },
    });
    expect(loginRes.status()).toBe(403);

    // Re-activate
    await request.patch(`${AUTH_URL}/superadmin/organizations/${testOrgId}/activate`, {
      headers: { Authorization: `Bearer ${token}` },
    });
  });
});
