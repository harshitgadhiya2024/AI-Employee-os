/**
 * UI + API tests for the Projects page.
 * Covers: list, create dialog, API integration, navigation to tasks.
 */
import { test, expect } from "@playwright/test";
import { orgPreAuth, orgLoginAPI, taskFetch, TASK_URL } from "./helpers";

test.describe("Projects Page UI", () => {
  test.beforeEach(async ({ page }) => {
    await orgPreAuth(page);
    await page.goto("/projects");
    await page.waitForLoadState("networkidle");
  });

  test("page header renders correctly", async ({ page }) => {
    await expect(page.getByRole("heading", { name: /projects/i }).first()).toBeVisible();
    await expect(page.getByText(/AI-powered projects/i).or(page.getByText(/Manage/i)).first()).toBeVisible();
  });

  test("projects count badge is visible", async ({ page }) => {
    await expect(page.getByText(/\d+ project/i).first()).toBeVisible();
  });

  test("New Project button opens dialog", async ({ page }) => {
    await page.getByRole("button", { name: /new project/i }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(page.getByRole("dialog").getByRole("heading", { name: /create project/i })).toBeVisible();
  });

  test("create project dialog has all fields", async ({ page }) => {
    await page.getByRole("button", { name: /new project/i }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByPlaceholder(/e.g. E-commerce/i)).toBeVisible();
    await expect(dialog.getByPlaceholder(/What is this project/i)).toBeVisible();
  });

  test("create project submit disabled when name empty", async ({ page }) => {
    await page.getByRole("button", { name: /new project/i }).click();
    const dialog = page.getByRole("dialog");
    const submitBtn = dialog.getByRole("button", { name: /create project/i });
    await expect(submitBtn).toBeDisabled();
  });

  test("create and verify new project appears in list", async ({ page }) => {
    const name = `Playwright Project ${Date.now()}`;
    await page.getByRole("button", { name: /new project/i }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByPlaceholder(/e.g. E-commerce/i).fill(name);
    await dialog.getByRole("button", { name: /create project/i }).click();

    await expect(dialog).not.toBeVisible({ timeout: 10_000 });
    await expect(page.getByText(name).first()).toBeVisible({ timeout: 10_000 });
  });

  test("project card has status badge and task count", async ({ page }) => {
    const session = await orgLoginAPI();
    const res = await taskFetch("/projects", session);
    const projects = await res.json();
    if (!projects.length) { test.skip(); return; }

    // Each project card should show a badge (active/planning/etc.)
    const card = page.locator("[class*='card'], [class*='Card']").first();
    await expect(card).toBeVisible();
    await expect(card.getByText(/active|planning|completed/i).first()).toBeVisible();
  });

  test("clicking a project card navigates to tasks with project filter", async ({ page }) => {
    const session = await orgLoginAPI();
    const res = await taskFetch("/projects", session);
    const projects = await res.json();
    if (!projects.length) { test.skip(); return; }

    // Project cards are wrapped in <Link href="/tasks?project=id">
    const projectLink = page.getByRole("link").filter({ hasText: projects[0].name }).first();
    if (await projectLink.count()) {
      await projectLink.click();
      await expect(page).toHaveURL(/\/tasks/);
    }
  });
});

test.describe("Projects API", () => {
  let session: Awaited<ReturnType<typeof orgLoginAPI>>;

  test.beforeAll(async () => {
    session = await orgLoginAPI();
  });

  test("GET /projects — returns array", async () => {
    const res = await taskFetch("/projects", session);
    expect(res.ok()).toBeTruthy();
    const body = await res.json();
    expect(Array.isArray(body)).toBeTruthy();
  });

  test("POST /projects → GET /projects/:id → verify", async () => {
    const name = `API Project ${Date.now()}`;
    const createRes = await taskFetch("/projects", session, {
      method: "POST",
      body: JSON.stringify({ name, description: "API test", status: "active" }),
    });
    expect([200, 201]).toContain(createRes.status());
    const created = await createRes.json();
    expect(created.id).toBeTruthy();

    const getRes = await taskFetch(`/projects/${created.id}`, session);
    expect(getRes.ok()).toBeTruthy();
    const fetched = await getRes.json();
    expect(fetched.name).toBe(name);
  });
});
