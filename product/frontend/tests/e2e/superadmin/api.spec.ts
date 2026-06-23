/**
 * Direct API tests for all superadmin endpoints.
 * These run against the auth-service at http://localhost:8001.
 */
import { test, expect } from "@playwright/test";
import { SA_EMAIL, SA_PASSWORD, AUTH_URL, saLoginAPI } from "./helpers";

let token = "";

test.describe("SuperAdmin API", () => {
  test.beforeAll(async () => {
    token = await saLoginAPI();
    expect(token).toBeTruthy();
  });

  // ── Auth ─────────────────────────────────────────────────────────────────────

  test("POST /superadmin/login — success", async ({ request }) => {
    const res = await request.post(`${AUTH_URL}/superadmin/login`, {
      data: { email: SA_EMAIL, password: SA_PASSWORD },
    });
    expect(res.ok()).toBeTruthy();
    const body = await res.json();
    expect(body).toHaveProperty("access_token");
    expect(body).toHaveProperty("admin");
    expect(body.admin.role).toBe("owner");
  });

  test("POST /superadmin/login — wrong password → 401", async ({ request }) => {
    const res = await request.post(`${AUTH_URL}/superadmin/login`, {
      data: { email: SA_EMAIL, password: "WrongPass!" },
    });
    expect(res.status()).toBe(401);
  });

  test("POST /superadmin/login — unknown email → 401", async ({ request }) => {
    const res = await request.post(`${AUTH_URL}/superadmin/login`, {
      data: { email: "nobody@example.com", password: "irrelevant" },
    });
    expect(res.status()).toBe(401);
  });

  // ── Me ───────────────────────────────────────────────────────────────────────

  test("GET /superadmin/me — returns current admin", async ({ request }) => {
    const res = await request.get(`${AUTH_URL}/superadmin/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(res.ok()).toBeTruthy();
    const body = await res.json();
    expect(body.email).toBe(SA_EMAIL);
    expect(body.role).toBe("owner");
  });

  test("GET /superadmin/me — no token → 401 or 403", async ({ request }) => {
    const res = await request.get(`${AUTH_URL}/superadmin/me`);
    expect([401, 403]).toContain(res.status());
  });

  // ── Stats ────────────────────────────────────────────────────────────────────

  test("GET /superadmin/stats — returns platform stats", async ({ request }) => {
    const res = await request.get(`${AUTH_URL}/superadmin/stats`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(res.ok()).toBeTruthy();
    const body = await res.json();
    expect(body).toHaveProperty("total_orgs");
    expect(body).toHaveProperty("total_users");
    expect(body).toHaveProperty("active_orgs");
  });

  // ── Organizations ─────────────────────────────────────────────────────────────

  test("GET /superadmin/organizations — returns list", async ({ request }) => {
    const res = await request.get(`${AUTH_URL}/superadmin/organizations`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(res.ok()).toBeTruthy();
    const body = await res.json();
    expect(Array.isArray(body)).toBeTruthy();
  });

  // ── Team management ──────────────────────────────────────────────────────────

  test("GET /superadmin/team — returns team list with owner", async ({ request }) => {
    const res = await request.get(`${AUTH_URL}/superadmin/team`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(res.ok()).toBeTruthy();
    const body = await res.json();
    expect(Array.isArray(body)).toBeTruthy();
    const owner = body.find((m: any) => m.role === "owner");
    expect(owner).toBeTruthy();
  });

  test("POST /superadmin/team — add, then delete support member", async ({ request }) => {
    const ts = Date.now();
    const newEmail = `support+${ts}@playwright.example.com`;

    // Create
    const createRes = await request.post(`${AUTH_URL}/superadmin/team`, {
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      data: { email: newEmail, password: "TestPass@123", full_name: "Support Tester", role: "support" },
    });
    expect(createRes.ok()).toBeTruthy();
    const created = await createRes.json();
    expect(created.email).toBe(newEmail);
    expect(created.role).toBe("support");

    // Delete
    const deleteRes = await request.delete(`${AUTH_URL}/superadmin/team/${created.id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(deleteRes.ok()).toBeTruthy();
  });

  test("POST /superadmin/team — readonly cannot add members → 403", async ({ request }) => {
    const ts = Date.now();
    const readonlyEmail = `readonly+${ts}@playwright.example.com`;

    // Create a readonly member first
    const createRes = await request.post(`${AUTH_URL}/superadmin/team`, {
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      data: { email: readonlyEmail, password: "ReadOnly@123", full_name: "Readonly Tester", role: "readonly" },
    });
    expect(createRes.ok()).toBeTruthy();
    const readonly = await createRes.json();

    // Login as readonly
    const loginRes = await request.post(`${AUTH_URL}/superadmin/login`, {
      data: { email: readonlyEmail, password: "ReadOnly@123" },
    });
    expect(loginRes.ok()).toBeTruthy();
    const { access_token: roToken } = await loginRes.json();

    // Try to add another member — should be 403
    const forbidden = await request.post(`${AUTH_URL}/superadmin/team`, {
      headers: { Authorization: `Bearer ${roToken}`, "Content-Type": "application/json" },
      data: { email: `another+${ts}@playwright.example.com`, password: "Pass@123", full_name: "Another", role: "support" },
    });
    expect(forbidden.status()).toBe(403);

    // Cleanup
    await request.delete(`${AUTH_URL}/superadmin/team/${readonly.id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
  });
});
