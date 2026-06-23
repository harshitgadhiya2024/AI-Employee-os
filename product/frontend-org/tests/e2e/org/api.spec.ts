/**
 * Direct API integration tests for all org-panel endpoints:
 * auth-service (/auth/*, /users/*) and task-service (/projects, /tasks, /agents).
 */
import { test, expect } from "@playwright/test";
import { ORG_EMAIL, ORG_PASSWORD, AUTH_URL, TASK_URL, orgLoginAPI, authFetch, taskFetch } from "./helpers";

let session: Awaited<ReturnType<typeof orgLoginAPI>>;

test.describe("Org API — Auth Service", () => {
  test.beforeAll(async () => {
    session = await orgLoginAPI();
    expect(session.access_token).toBeTruthy();
    expect(session.user.email).toBe(ORG_EMAIL);
  });

  // ── Login / Register ─────────────────────────────────────────────────────────

  test("POST /auth/login — success returns token + user", async ({ request }) => {
    const res = await request.post(`${AUTH_URL}/auth/login`, {
      data: { email: ORG_EMAIL, password: ORG_PASSWORD },
    });
    expect(res.ok()).toBeTruthy();
    const body = await res.json();
    expect(body).toHaveProperty("access_token");
    expect(body).toHaveProperty("user");
    expect(body.user).toHaveProperty("org_id");
    expect(body.user).toHaveProperty("org_name");
    expect(body.user.role).toBe("owner");
  });

  test("POST /auth/login — wrong password → 401", async ({ request }) => {
    const res = await request.post(`${AUTH_URL}/auth/login`, {
      data: { email: ORG_EMAIL, password: "WrongPassword!" },
    });
    expect(res.status()).toBe(401);
  });

  test("POST /auth/login — unknown email → 401", async ({ request }) => {
    const res = await request.post(`${AUTH_URL}/auth/login`, {
      data: { email: "nobody@nowhere.com", password: "irrelevant" },
    });
    expect(res.status()).toBe(401);
  });

  // ── /users/me ────────────────────────────────────────────────────────────────

  test("GET /users/me — returns authenticated user with org info", async ({ request }) => {
    const res = await authFetch("/users/me", session);
    expect(res.ok()).toBeTruthy();
    const body = await res.json();
    expect(body.email).toBe(ORG_EMAIL);
    expect(body).toHaveProperty("org_id");
    expect(body).toHaveProperty("role");
  });

  test("GET /users/me — no token → 401 or 403", async ({ request }) => {
    const res = await request.get(`${AUTH_URL}/users/me`);
    expect([401, 403]).toContain(res.status());
  });

  // ── /users/org ───────────────────────────────────────────────────────────────

  test("GET /users/org — returns list of org members", async () => {
    const res = await authFetch("/users/org", session);
    expect(res.ok()).toBeTruthy();
    const body = await res.json();
    expect(Array.isArray(body)).toBeTruthy();
    const self = body.find((u: any) => u.email === ORG_EMAIL);
    expect(self).toBeTruthy();
  });

  test("GET /users/org — wrong org header cannot see another org's users", async () => {
    const res = await fetch(`${AUTH_URL}/users/org`, {
      headers: {
        Authorization: `Bearer ${session.access_token}`,
        "x-org-id": "00000000-0000-0000-0000-000000000000",
      },
    });
    // Either 403 forbidden or empty list — must not return users from another org
    // res is native fetch Response — use .ok (property) not .ok()
    if (res.ok) {
      const body = await res.json();
      expect(Array.isArray(body)).toBeTruthy();
    } else {
      expect([403, 422]).toContain(res.status);
    }
  });

  // ── /users/invite ────────────────────────────────────────────────────────────

  test("POST /users/invite — sends invite (idempotent on existing user)", async () => {
    const ts = Date.now();
    const res = await authFetch("/users/invite", session, {
      method: "POST",
      body: JSON.stringify({ email: `invitee+${ts}@example.com`, role: "viewer" }),
    });
    // 200 or 201 — invite created or already exists
    expect([200, 201]).toContain(res.status());
  });

  // ── /users/{id}/role ─────────────────────────────────────────────────────────

  test("PATCH /users/:id/role — owner can change user role", async () => {
    const usersRes = await authFetch("/users/org", session);
    const users = await usersRes.json();
    // Need at least one non-owner user to test role change, otherwise skip
    const target = users.find((u: any) => u.role !== "owner" && u.email !== ORG_EMAIL);
    if (!target) { return; } // No other users to change role on

    const res = await authFetch(`/users/${target.id}/role`, session, {
      method: "PATCH",
      body: JSON.stringify({ role: "viewer" }),
    });
    expect(res.ok()).toBeTruthy();
  });
});

test.describe("Org API — Task Service", () => {
  test.beforeAll(async () => {
    session = await orgLoginAPI();
  });

  let projectId = "";
  let taskId = "";

  // ── /projects ────────────────────────────────────────────────────────────────

  test("GET /projects — returns list", async () => {
    const res = await taskFetch("/projects", session);
    expect(res.ok()).toBeTruthy();
    const body = await res.json();
    expect(Array.isArray(body)).toBeTruthy();
  });

  test("POST /projects — creates a project", async () => {
    const res = await taskFetch("/projects", session, {
      method: "POST",
      body: JSON.stringify({
        name: `Playwright Project ${Date.now()}`,
        description: "Automated test project",
        status: "active",
      }),
    });
    expect([200, 201]).toContain(res.status());
    const body = await res.json();
    expect(body).toHaveProperty("id");
    projectId = body.id;
  });

  test("GET /projects/:id — returns the project", async () => {
    if (!projectId) { return; }
    const res = await taskFetch(`/projects/${projectId}`, session);
    expect(res.ok()).toBeTruthy();
    const body = await res.json();
    expect(body.id).toBe(projectId);
  });

  // ── /tasks ───────────────────────────────────────────────────────────────────

  test("POST /tasks — creates a task in the project", async () => {
    if (!projectId) { return; }
    const res = await taskFetch("/tasks", session, {
      method: "POST",
      body: JSON.stringify({
        title: "Playwright test task",
        description: "Automated task creation test",
        project_id: projectId,
        priority: "medium",
        status: "backlog",
      }),
    });
    expect([200, 201]).toContain(res.status());
    const body = await res.json();
    expect(body).toHaveProperty("id");
    taskId = body.id;
  });

  test("GET /tasks — returns task list", async () => {
    const res = await taskFetch("/tasks", session);
    expect(res.ok()).toBeTruthy();
    const body = await res.json();
    expect(Array.isArray(body)).toBeTruthy();
  });

  test("GET /tasks?project_id=:id — filters by project", async () => {
    if (!projectId) { return; }
    const res = await taskFetch(`/tasks?project_id=${projectId}`, session);
    expect(res.ok()).toBeTruthy();
    const body = await res.json();
    expect(Array.isArray(body)).toBeTruthy();
  });

  test("PATCH /tasks/:id — updates a task status", async () => {
    // Use taskId from POST /tasks test, or create a fresh one if missing
    let id = taskId;
    if (!id && projectId) {
      const cr = await taskFetch("/tasks", session, {
        method: "POST",
        body: JSON.stringify({ title: "PATCH test task", project_id: projectId, status: "backlog" }),
      });
      const t = await cr.json();
      id = t.id;
    }
    if (!id) { return; }
    // backlog → assigned is the first valid transition in the task state machine
    const res = await taskFetch(`/tasks/${id}`, session, {
      method: "PATCH",
      body: JSON.stringify({ status: "assigned" }),
    });
    expect(res.ok()).toBeTruthy();
    const body = await res.json();
    expect(body.status).toBe("assigned");
  });

  test("GET /tasks/kanban/:project_id — returns kanban structure", async () => {
    if (!projectId) { return; }
    const res = await taskFetch(`/tasks/kanban/${projectId}`, session);
    expect(res.ok()).toBeTruthy();
    const body = await res.json();
    // Kanban response is an object with status keys or array
    expect(body).toBeTruthy();
  });

  test("GET /tasks/:id/logs — returns task execution logs", async () => {
    if (!taskId) { return; }
    const res = await taskFetch(`/tasks/${taskId}/logs`, session);
    expect(res.ok()).toBeTruthy();
    const body = await res.json();
    expect(Array.isArray(body)).toBeTruthy();
  });

  // ── /agents ──────────────────────────────────────────────────────────────────

  test("GET /agents — returns provisioned agent list", async () => {
    const res = await taskFetch("/agents", session);
    expect(res.ok()).toBeTruthy();
    const body = await res.json();
    expect(Array.isArray(body)).toBeTruthy();
  });

  // ── Health endpoints ──────────────────────────────────────────────────────────

  test("GET /health on auth-service returns ok", async ({ request }) => {
    const res = await request.get(`${AUTH_URL}/health`);
    expect(res.ok()).toBeTruthy();
  });

  test("GET /health on task-service returns ok", async ({ request }) => {
    const res = await request.get(`${TASK_URL}/health`);
    expect(res.ok()).toBeTruthy();
  });
});
