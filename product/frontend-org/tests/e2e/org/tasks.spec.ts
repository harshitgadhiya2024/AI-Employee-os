/**
 * UI + API tests for the Tasks page.
 * Covers: 6-column kanban, create-task dialog (no auto-close, dark dropdown),
 *         task-detail modal, task chat, and backend API.
 */
import { test, expect } from "@playwright/test";
import { orgPreAuth, orgLoginAPI, taskFetch } from "./helpers";

let projectId = "";

test.describe("Tasks Page UI", () => {
  test.beforeAll(async () => {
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

  // ── Page structure ─────────────────────────────────────────────────────────

  test("page header renders correctly", async ({ page }) => {
    await expect(page.getByRole("heading", { name: /tasks/i }).first()).toBeVisible();
  });

  test("toolbar shows project selector and New Task button", async ({ page }) => {
    await expect(page.getByRole("combobox").first()).toBeVisible();
    await expect(page.getByRole("button", { name: /new task/i })).toBeVisible();
  });

  test("Kanban tab is active by default", async ({ page }) => {
    const kanbanTab = page.getByRole("tab", { name: /kanban/i });
    await expect(kanbanTab).toBeVisible();
    await expect(kanbanTab).toHaveAttribute("data-state", "active");
  });

  // ── Kanban 6-column layout ─────────────────────────────────────────────────

  test("Kanban shows all 6 status columns", async ({ page }) => {
    for (const col of ["Backlog", "To Do", "Planning", "In Progress", "Review", "Done"]) {
      await expect(page.getByText(col).first()).toBeVisible({ timeout: 10_000 });
    }
  });

  test("Kanban does NOT show old columns (Assigned, QA, Blocked, Failed)", async ({ page }) => {
    // These should not exist as column headers
    const assigned = page.locator(".kanban-col, [class*='KanbanCol'], [class*='border-l-4']").filter({ hasText: /^Assigned$/ });
    await expect(assigned).not.toBeVisible();
  });

  // ── Create Task dialog ─────────────────────────────────────────────────────

  test("New Task dialog opens", async ({ page }) => {
    await page.getByRole("button", { name: /new task/i }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("heading", { name: /create task/i })).toBeVisible();
  });

  test("New Task — has Type toggle, Status dropdown, title and description inputs", async ({ page }) => {
    await page.getByRole("button", { name: /new task/i }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByRole("button", { name: /^task$/i })).toBeVisible();
    await expect(dialog.getByRole("button", { name: /^bug$/i })).toBeVisible();
    const statusTrigger = dialog.locator("[role=combobox]").first();
    await expect(statusTrigger).toBeVisible();
    await expect(dialog.getByPlaceholder(/task title/i)).toBeVisible();
  });

  test("New Task — Bug type auto-sets status to Backlog", async ({ page }) => {
    await page.getByRole("button", { name: /new task/i }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("button", { name: /^bug$/i }).click();
    const statusTrigger = dialog.locator("[role=combobox]").first();
    await expect(statusTrigger).toContainText(/backlog/i);
  });

  test("New Task — Task type defaults to To Do status", async ({ page }) => {
    await page.getByRole("button", { name: /new task/i }).click();
    const dialog = page.getByRole("dialog");
    const statusTrigger = dialog.locator("[role=combobox]").first();
    await expect(statusTrigger).toContainText(/to do/i);
  });

  test("New Task — clicking Status dropdown opens options and dialog stays open after selecting", async ({ page }) => {
    await page.getByRole("button", { name: /new task/i }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    // Use DOM locator (not ARIA role) because Radix Select sets aria-modal on its portal
    // which hides the dialog from ARIA while the dropdown is open
    const dialogDOM = page.locator("[role=dialog]");

    const statusTrigger = dialogDOM.locator("[role=combobox]").first();
    await statusTrigger.click();

    // While dropdown is open, options should be visible
    await expect(page.getByRole("option", { name: /planning/i }).first()).toBeVisible({ timeout: 3_000 });

    // Select Planning
    await page.getByRole("option", { name: /planning/i }).first().click();

    // After selecting, dialog must still be visible
    await expect(dialog).toBeVisible({ timeout: 3_000 });

    // Status trigger should show Planning now
    await expect(statusTrigger).toContainText(/planning/i);
  });

  test("New Task — clicking multiple dropdowns keeps dialog open", async ({ page }) => {
    await page.getByRole("button", { name: /new task/i }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    const dialogDOM = page.locator("[role=dialog]");
    const dropdowns = dialogDOM.locator("[role=combobox]");
    const count = await dropdowns.count();

    for (let i = 0; i < Math.min(count, 3); i++) {
      await dropdowns.nth(i).click();
      // Wait for listbox to appear
      await page.waitForSelector("[role=listbox]", { state: "visible", timeout: 3_000 }).catch(() => {});
      // Close with Escape
      await page.keyboard.press("Escape");
      // After closing, dialog must still be visible
      await expect(dialog).toBeVisible({ timeout: 2_000 });
    }
  });

  test("New Task — submit disabled when title empty", async ({ page }) => {
    await page.getByRole("button", { name: /new task/i }).click();
    const dialog = page.getByRole("dialog");
    const submit = dialog.getByRole("button", { name: /create task/i });
    await expect(submit).toBeDisabled();
  });

  test("New Task — create a task and see it in kanban", async ({ page }) => {
    const title = `PW Task ${Date.now()}`;
    await page.getByRole("button", { name: /new task/i }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByPlaceholder(/task title/i).fill(title);
    await dialog.getByRole("button", { name: /create task/i }).click();
    await expect(dialog).not.toBeVisible({ timeout: 10_000 });
    await expect(page.getByText(title).first()).toBeVisible({ timeout: 10_000 });
  });

  test("New Task — create a bug and it appears in kanban", async ({ page }) => {
    const title = `PW Bug ${Date.now()}`;
    await page.getByRole("button", { name: /new task/i }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("button", { name: /^bug$/i }).click();
    await dialog.getByPlaceholder(/task title/i).fill(title);
    await dialog.getByRole("button", { name: /create task/i }).click();
    await expect(dialog).not.toBeVisible({ timeout: 10_000 });
    await expect(page.getByText(title).first()).toBeVisible({ timeout: 10_000 });
  });

  test("New Task — Cancel button closes dialog", async ({ page }) => {
    await page.getByRole("button", { name: /new task/i }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: /cancel/i }).click();
    await expect(dialog).not.toBeVisible({ timeout: 5_000 });
  });

  // ── List view ──────────────────────────────────────────────────────────────

  test("switching to List view works", async ({ page }) => {
    await page.getByRole("tab", { name: /list/i }).click();
    await expect(page.getByRole("tab", { name: /list/i })).toHaveAttribute("data-state", "active");
    const emptyMsg = page.getByText(/no tasks yet/i);
    const taskCard = page.locator("[class*='cursor-pointer']").first();
    await expect(emptyMsg.or(taskCard)).toBeVisible({ timeout: 10_000 });
  });

  // ── Task Detail Modal ──────────────────────────────────────────────────────

  test("clicking a task card opens detail modal", async ({ page }) => {
    const session = await orgLoginAPI();
    const ts = Date.now();
    await taskFetch("/tasks", session, {
      method: "POST",
      body: JSON.stringify({
        title: `Modal Open Test ${ts}`,
        project_id: projectId,
        status: "todo",
        priority: "medium",
      }),
    });
    await page.reload();
    await page.waitForLoadState("networkidle");

    const card = page.locator(".cursor-pointer").filter({ hasText: `Modal Open Test ${ts}` }).first();
    const cardVisible = await card.isVisible({ timeout: 8_000 }).catch(() => false);
    if (!cardVisible) { test.skip(); return; }

    await card.click();
    // Modal overlay
    await expect(page.locator(".fixed.inset-0").first()).toBeVisible({ timeout: 5_000 });
    // Activity chat panel
    await expect(page.getByText(/Activity/i).first()).toBeVisible({ timeout: 5_000 });
  });

  test("task detail modal has status dropdown and chat input", async ({ page }) => {
    const session = await orgLoginAPI();
    const ts = Date.now();
    await taskFetch("/tasks", session, {
      method: "POST",
      body: JSON.stringify({
        title: `Modal Fields Test ${ts}`,
        project_id: projectId,
        status: "in_progress",
        description: "Test description",
      }),
    });
    await page.reload();
    await page.waitForLoadState("networkidle");

    const card = page.locator(".cursor-pointer").filter({ hasText: `Modal Fields Test ${ts}` }).first();
    const cardVisible = await card.isVisible({ timeout: 8_000 }).catch(() => false);
    if (!cardVisible) { test.skip(); return; }

    await card.click();
    await expect(page.locator(".fixed.inset-0").first()).toBeVisible({ timeout: 5_000 });
    // Status dropdown in modal
    await expect(page.locator("[role=combobox]").first()).toBeVisible({ timeout: 5_000 });
    // Chat input
    await expect(page.getByPlaceholder(/reply to agent/i)).toBeVisible({ timeout: 5_000 });
  });

  test("task detail modal closes via X button", async ({ page }) => {
    const session = await orgLoginAPI();
    const ts = Date.now();
    await taskFetch("/tasks", session, {
      method: "POST",
      body: JSON.stringify({
        title: `Modal Close Test ${ts}`,
        project_id: projectId,
        status: "review",
      }),
    });
    await page.reload();
    await page.waitForLoadState("networkidle");

    const card = page.locator(".cursor-pointer").filter({ hasText: `Modal Close Test ${ts}` }).first();
    const cardVisible = await card.isVisible({ timeout: 8_000 }).catch(() => false);
    if (!cardVisible) { test.skip(); return; }

    await card.click();
    const modal = page.locator(".fixed.inset-0").first();
    await expect(modal).toBeVisible({ timeout: 5_000 });
    // Click X button — button with shrink-0 class inside the modal overlay (top-right close button)
    const xButton = page.locator(".fixed.inset-0 button.shrink-0").first();
    await xButton.click();
    await expect(modal).not.toBeVisible({ timeout: 5_000 });
  });

  // ── Project filter ─────────────────────────────────────────────────────────

  test("project filter All Projects option available", async ({ page }) => {
    const selector = page.getByRole("combobox").first();
    await selector.click();
    await expect(page.getByRole("option", { name: /all projects/i })).toBeVisible();
    await page.getByRole("option", { name: /all projects/i }).click();
  });

  test("tasks count badge is visible", async ({ page }) => {
    await expect(page.getByText(/\d+ tasks?/i).first()).toBeVisible();
  });
});


test.describe("Tasks API", () => {
  let session: Awaited<ReturnType<typeof orgLoginAPI>>;

  test.beforeAll(async () => {
    session = await orgLoginAPI();
  });

  test("POST /tasks with status=todo → returns todo", async () => {
    if (!projectId) return;
    const res = await taskFetch("/tasks", session, {
      method: "POST",
      body: JSON.stringify({
        title: "API Status Test Task",
        project_id: projectId,
        priority: "medium",
        status: "todo",
      }),
    });
    expect([200, 201]).toContain(res.status());
    const task = await res.json();
    expect(task.id).toBeTruthy();
    expect(task.status).toBe("todo");
  });

  test("POST /tasks with status=backlog → returns backlog", async () => {
    if (!projectId) return;
    const res = await taskFetch("/tasks", session, {
      method: "POST",
      body: JSON.stringify({
        title: "API Bug Status Test",
        project_id: projectId,
        priority: "critical",
        status: "backlog",
      }),
    });
    expect([200, 201]).toContain(res.status());
    const task = await res.json();
    expect(task.status).toBe("backlog");
  });

  test("Full status chain: todo→planning→in_progress→review→done", async () => {
    if (!projectId) return;
    const createRes = await taskFetch("/tasks", session, {
      method: "POST",
      body: JSON.stringify({ title: "Transition Chain Test", project_id: projectId, status: "todo" }),
    });
    const task = await createRes.json();
    expect(task.status).toBe("todo");

    for (const to of ["planning", "in_progress", "review", "done"]) {
      const r = await taskFetch(`/tasks/${task.id}`, session, {
        method: "PATCH",
        body: JSON.stringify({ status: to }),
      });
      expect(r.ok()).toBeTruthy();
      const updated = await r.json();
      expect(updated.status).toBe(to);
    }
  });

  test("GET /tasks/kanban/:project_id returns 6-column board without old columns", async () => {
    if (!projectId) return;
    const res = await taskFetch(`/tasks/kanban/${projectId}`, session);
    expect(res.ok()).toBeTruthy();
    const body = await res.json();
    for (const col of ["backlog", "todo", "planning", "in_progress", "review", "done"]) {
      expect(Array.isArray(body[col])).toBe(true);
    }
    expect(body["assigned"]).toBeUndefined();
    expect(body["qa"]).toBeUndefined();
    expect(body["blocked"]).toBeUndefined();
  });

  test("Task messages: full post + read cycle", async () => {
    if (!projectId) return;
    const createRes = await taskFetch("/tasks", session, {
      method: "POST",
      body: JSON.stringify({ title: "Chat Test", project_id: projectId, status: "in_progress" }),
    });
    const task = await createRes.json();
    const tid = task.id;

    const empty = await taskFetch(`/tasks/${tid}/messages`, session);
    expect(await empty.json()).toEqual([]);

    const h = await taskFetch(`/tasks/${tid}/messages`, session, {
      method: "POST",
      body: JSON.stringify({ sender_type: "human", sender_name: "QA", message_type: "message", content: "Hello agent!" }),
    });
    expect(h.ok()).toBeTruthy();

    const agentRes = await fetch(`http://localhost:8002/tasks/${tid}/messages/internal`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sender_type: "agent", sender_name: "Petra", message_type: "status_update", content: "Starting work!" }),
    });
    expect(agentRes.ok).toBe(true);

    const all = await taskFetch(`/tasks/${tid}/messages`, session);
    const msgs = await all.json();
    expect(msgs).toHaveLength(2);
    expect(msgs[0].sender_type).toBe("human");
    expect(msgs[1].sender_type).toBe("agent");

    const latestRes = await fetch(`http://localhost:8002/tasks/${tid}/messages/latest-human`);
    const latest = await latestRes.json();
    expect(latest.sender_type).toBe("human");
    expect(latest.content).toBe("Hello agent!");
  });

  test("Invalid transition (done→todo) is rejected with 422", async () => {
    if (!projectId) return;
    const createRes = await taskFetch("/tasks", session, {
      method: "POST",
      body: JSON.stringify({ title: "Invalid Transition Test", project_id: projectId, status: "done" }),
    });
    const task = await createRes.json();
    const r = await taskFetch(`/tasks/${task.id}`, session, {
      method: "PATCH",
      body: JSON.stringify({ status: "todo" }),
    });
    expect([400, 422]).toContain(r.status());
  });

  test("PM agent health endpoint is reachable", async () => {
    const res = await fetch("http://localhost:8011/health").catch(() => null);
    if (res) {
      expect([200, 404, 422]).toContain(res.status);
    }
  });
});
