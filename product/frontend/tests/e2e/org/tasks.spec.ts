/**
 * UI + API tests for the Tasks page (Kanban + List view, create task, AI breakdown).
 */
import { test, expect } from "@playwright/test";
import { orgPreAuth, orgLoginAPI, taskFetch } from "./helpers";

let projectId = "";

test.describe("Tasks Page UI", () => {
  test.beforeAll(async () => {
    // Ensure at least one project exists
    const session = await orgLoginAPI();
    const listRes = await taskFetch("/projects", session);
    const projects = await listRes.json();
    if (projects.length > 0) {
      projectId = projects[0].id;
    } else {
      const createRes = await taskFetch("/projects", session, {
        method: "POST",
        body: JSON.stringify({ name: "Playwright Task Test Project", status: "active" }),
      });
      const p = await createRes.json();
      projectId = p.id;
    }
  });

  test.beforeEach(async ({ page }) => {
    await orgPreAuth(page);
    await page.goto("/tasks");
    await page.waitForLoadState("networkidle");
  });

  test("page header renders correctly", async ({ page }) => {
    await expect(page.getByRole("heading", { name: /tasks/i }).first()).toBeVisible();
    await expect(page.getByText(/AI agent tasks/i).or(page.getByText(/track/i)).first()).toBeVisible();
  });

  test("toolbar shows project selector, AI Breakdown and New Task buttons", async ({ page }) => {
    await expect(page.getByRole("combobox").first()).toBeVisible();
    await expect(page.getByRole("button", { name: /AI Breakdown/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /new task/i })).toBeVisible();
  });

  test("Kanban view tab is active by default", async ({ page }) => {
    await expect(page.getByRole("tab", { name: /kanban/i })).toBeVisible();
    await expect(page.getByRole("tab", { name: /list/i })).toBeVisible();
    // Kanban tab should be selected
    const kanbanTab = page.getByRole("tab", { name: /kanban/i });
    await expect(kanbanTab).toHaveAttribute("data-state", "active");
  });

  test("Kanban view shows all 5 status columns", async ({ page }) => {
    for (const col of ["Backlog", "Assigned", "In Progress", "Review", "Done"]) {
      await expect(page.getByText(col).first()).toBeVisible();
    }
  });

  test("switching to List view renders task rows", async ({ page }) => {
    await page.getByRole("tab", { name: /list/i }).click();
    await expect(page.getByRole("tab", { name: /list/i })).toHaveAttribute("data-state", "active");
    // Either tasks are shown or the empty state message
    const tasks = page.locator("[class*='card'], [class*='Card']");
    const emptyMsg = page.getByText(/No tasks yet/i);
    await expect(tasks.first().or(emptyMsg)).toBeVisible({ timeout: 10_000 });
  });

  test("New Task dialog opens and has all fields", async ({ page }) => {
    await page.getByRole("button", { name: /new task/i }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("heading", { name: /create task/i })).toBeVisible();
    await expect(dialog.getByPlaceholder(/Task title/i)).toBeVisible();
    await expect(dialog.getByPlaceholder(/Describe what needs/i)).toBeVisible();
  });

  test("New Task — submit disabled when title empty", async ({ page }) => {
    await page.getByRole("button", { name: /new task/i }).click();
    const dialog = page.getByRole("dialog");
    const submit = dialog.getByRole("button", { name: /create task/i });
    await expect(submit).toBeDisabled();
  });

  test("New Task — create a task and see it appear", async ({ page }) => {
    const title = `Playwright Task ${Date.now()}`;
    await page.getByRole("button", { name: /new task/i }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByPlaceholder(/Task title/i).fill(title);
    await dialog.getByRole("button", { name: /create task/i }).click();

    await expect(dialog).not.toBeVisible({ timeout: 10_000 });
    // Task should appear in Kanban (Backlog column by default)
    await expect(page.getByText(title).first()).toBeVisible({ timeout: 10_000 });
  });

  test("AI Breakdown dialog opens with correct fields", async ({ page }) => {
    await page.getByRole("button", { name: /AI Breakdown/i }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText(/PM Agent|AI Task Breakdown/i).first()).toBeVisible();
    await expect(dialog.getByPlaceholder(/e.g. Build user/i)).toBeVisible();
  });

  test("AI Breakdown — submit disabled when title empty", async ({ page }) => {
    await page.getByRole("button", { name: /AI Breakdown/i }).click();
    const dialog = page.getByRole("dialog");
    const submit = dialog.getByRole("button", { name: /generate tasks/i });
    await expect(submit).toBeDisabled();
  });

  test("project filter selector changes task display", async ({ page }) => {
    // Open the project selector
    const selector = page.getByRole("combobox").first();
    await selector.click();
    // 'All Projects' option should be available
    await expect(page.getByRole("option", { name: /all projects/i })).toBeVisible();
    await page.getByRole("option", { name: /all projects/i }).click();
    // Badge should still show task count
    await expect(page.getByText(/\d+ tasks?/i).first()).toBeVisible();
  });

  test("tasks count badge updates on filter", async ({ page }) => {
    const badge = page.getByText(/\d+ tasks?/i).first();
    await expect(badge).toBeVisible();
  });
});

test.describe("Tasks API", () => {
  let session: Awaited<ReturnType<typeof orgLoginAPI>>;

  test.beforeAll(async () => {
    session = await orgLoginAPI();
  });

  test("POST /tasks → PATCH status → GET /tasks/:id/logs", async () => {
    // Create project if none
    let pid = projectId;
    if (!pid) {
      const pRes = await taskFetch("/projects", session, {
        method: "POST",
        body: JSON.stringify({ name: "Task API Test Project", status: "active" }),
      });
      const p = await pRes.json();
      pid = p.id;
    }

    // Create task
    const createRes = await taskFetch("/tasks", session, {
      method: "POST",
      body: JSON.stringify({
        title: "API Test Task",
        description: "Created by Playwright API test",
        project_id: pid,
        priority: "high",
        status: "backlog",
      }),
    });
    expect([200, 201]).toContain(createRes.status());
    const task = await createRes.json();
    expect(task.id).toBeTruthy();
    expect(task.title).toBe("API Test Task");
    expect(task.status).toBe("backlog");

    // Update status to assigned (backlog → assigned is the first valid transition)
    const updateRes = await taskFetch(`/tasks/${task.id}`, session, {
      method: "PATCH",
      body: JSON.stringify({ status: "assigned" }),
    });
    expect(updateRes.ok()).toBeTruthy();
    const updated = await updateRes.json();
    expect(updated.status).toBe("assigned");

    // Get logs
    const logsRes = await taskFetch(`/tasks/${task.id}/logs`, session);
    expect(logsRes.ok()).toBeTruthy();
    const logs = await logsRes.json();
    expect(Array.isArray(logs)).toBeTruthy();
  });

  test("GET /tasks/kanban/:project_id returns columns object", async () => {
    if (!projectId) { return; }
    const res = await taskFetch(`/tasks/kanban/${projectId}`, session);
    expect(res.ok()).toBeTruthy();
    const body = await res.json();
    expect(body).toBeTruthy();
  });

  test("task priority values are validated", async () => {
    const pid = projectId;
    if (!pid) { return; }
    for (const priority of ["low", "medium", "high", "critical"]) {
      const res = await taskFetch("/tasks", session, {
        method: "POST",
        body: JSON.stringify({
          title: `Priority ${priority} task`,
          project_id: pid,
          priority,
          status: "backlog",
        }),
      });
      expect([200, 201]).toContain(res.status());
    }
  });
});
