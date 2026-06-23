# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: org/tasks.spec.ts >> Tasks Page UI >> page header renders correctly
- Location: tests/e2e/org/tasks.spec.ts:33:7

# Error details

```
Error: Channel closed
```

```
Error: page.goto: net::ERR_ABORTED; maybe frame was detached?
Call log:
  - navigating to "http://localhost:3000/tasks", waiting until "load"

```

# Test source

```ts
  1   | /**
  2   |  * UI + API tests for the Tasks page (Kanban + List view, create task, AI breakdown).
  3   |  */
  4   | import { test, expect } from "@playwright/test";
  5   | import { orgPreAuth, orgLoginAPI, taskFetch } from "./helpers";
  6   | 
  7   | let projectId = "";
  8   | 
  9   | test.describe("Tasks Page UI", () => {
  10  |   test.beforeAll(async () => {
  11  |     // Ensure at least one project exists
  12  |     const session = await orgLoginAPI();
  13  |     const listRes = await taskFetch("/projects", session);
  14  |     const projects = await listRes.json();
  15  |     if (projects.length > 0) {
  16  |       projectId = projects[0].id;
  17  |     } else {
  18  |       const createRes = await taskFetch("/projects", session, {
  19  |         method: "POST",
  20  |         body: JSON.stringify({ name: "Playwright Task Test Project", status: "active" }),
  21  |       });
  22  |       const p = await createRes.json();
  23  |       projectId = p.id;
  24  |     }
  25  |   });
  26  | 
  27  |   test.beforeEach(async ({ page }) => {
  28  |     await orgPreAuth(page);
> 29  |     await page.goto("/tasks");
      |                ^ Error: page.goto: net::ERR_ABORTED; maybe frame was detached?
  30  |     await page.waitForLoadState("networkidle");
  31  |   });
  32  | 
  33  |   test("page header renders correctly", async ({ page }) => {
  34  |     await expect(page.getByRole("heading", { name: /tasks/i }).first()).toBeVisible();
  35  |     await expect(page.getByText(/AI agent tasks/i).or(page.getByText(/track/i)).first()).toBeVisible();
  36  |   });
  37  | 
  38  |   test("toolbar shows project selector, AI Breakdown and New Task buttons", async ({ page }) => {
  39  |     await expect(page.getByRole("combobox").first()).toBeVisible();
  40  |     await expect(page.getByRole("button", { name: /AI Breakdown/i })).toBeVisible();
  41  |     await expect(page.getByRole("button", { name: /new task/i })).toBeVisible();
  42  |   });
  43  | 
  44  |   test("Kanban view tab is active by default", async ({ page }) => {
  45  |     await expect(page.getByRole("tab", { name: /kanban/i })).toBeVisible();
  46  |     await expect(page.getByRole("tab", { name: /list/i })).toBeVisible();
  47  |     // Kanban tab should be selected
  48  |     const kanbanTab = page.getByRole("tab", { name: /kanban/i });
  49  |     await expect(kanbanTab).toHaveAttribute("data-state", "active");
  50  |   });
  51  | 
  52  |   test("Kanban view shows all 5 status columns", async ({ page }) => {
  53  |     for (const col of ["Backlog", "Assigned", "In Progress", "Review", "Done"]) {
  54  |       await expect(page.getByText(col).first()).toBeVisible();
  55  |     }
  56  |   });
  57  | 
  58  |   test("switching to List view renders task rows", async ({ page }) => {
  59  |     await page.getByRole("tab", { name: /list/i }).click();
  60  |     await expect(page.getByRole("tab", { name: /list/i })).toHaveAttribute("data-state", "active");
  61  |     // Either tasks are shown or the empty state message
  62  |     const tasks = page.locator("[class*='card'], [class*='Card']");
  63  |     const emptyMsg = page.getByText(/No tasks yet/i);
  64  |     await expect(tasks.first().or(emptyMsg)).toBeVisible({ timeout: 10_000 });
  65  |   });
  66  | 
  67  |   test("New Task dialog opens and has all fields", async ({ page }) => {
  68  |     await page.getByRole("button", { name: /new task/i }).click();
  69  |     const dialog = page.getByRole("dialog");
  70  |     await expect(dialog).toBeVisible();
  71  |     await expect(dialog.getByRole("heading", { name: /create task/i })).toBeVisible();
  72  |     await expect(dialog.getByPlaceholder(/Task title/i)).toBeVisible();
  73  |     await expect(dialog.getByPlaceholder(/Describe what needs/i)).toBeVisible();
  74  |   });
  75  | 
  76  |   test("New Task — submit disabled when title empty", async ({ page }) => {
  77  |     await page.getByRole("button", { name: /new task/i }).click();
  78  |     const dialog = page.getByRole("dialog");
  79  |     const submit = dialog.getByRole("button", { name: /create task/i });
  80  |     await expect(submit).toBeDisabled();
  81  |   });
  82  | 
  83  |   test("New Task — create a task and see it appear", async ({ page }) => {
  84  |     const title = `Playwright Task ${Date.now()}`;
  85  |     await page.getByRole("button", { name: /new task/i }).click();
  86  |     const dialog = page.getByRole("dialog");
  87  |     await dialog.getByPlaceholder(/Task title/i).fill(title);
  88  |     await dialog.getByRole("button", { name: /create task/i }).click();
  89  | 
  90  |     await expect(dialog).not.toBeVisible({ timeout: 10_000 });
  91  |     // Task should appear in Kanban (Backlog column by default)
  92  |     await expect(page.getByText(title).first()).toBeVisible({ timeout: 10_000 });
  93  |   });
  94  | 
  95  |   test("AI Breakdown dialog opens with correct fields", async ({ page }) => {
  96  |     await page.getByRole("button", { name: /AI Breakdown/i }).click();
  97  |     const dialog = page.getByRole("dialog");
  98  |     await expect(dialog).toBeVisible();
  99  |     await expect(dialog.getByText(/PM Agent|AI Task Breakdown/i).first()).toBeVisible();
  100 |     await expect(dialog.getByPlaceholder(/e.g. Build user/i)).toBeVisible();
  101 |   });
  102 | 
  103 |   test("AI Breakdown — submit disabled when title empty", async ({ page }) => {
  104 |     await page.getByRole("button", { name: /AI Breakdown/i }).click();
  105 |     const dialog = page.getByRole("dialog");
  106 |     const submit = dialog.getByRole("button", { name: /generate tasks/i });
  107 |     await expect(submit).toBeDisabled();
  108 |   });
  109 | 
  110 |   test("project filter selector changes task display", async ({ page }) => {
  111 |     // Open the project selector
  112 |     const selector = page.getByRole("combobox").first();
  113 |     await selector.click();
  114 |     // 'All Projects' option should be available
  115 |     await expect(page.getByRole("option", { name: /all projects/i })).toBeVisible();
  116 |     await page.getByRole("option", { name: /all projects/i }).click();
  117 |     // Badge should still show task count
  118 |     await expect(page.getByText(/\d+ tasks?/i).first()).toBeVisible();
  119 |   });
  120 | 
  121 |   test("tasks count badge updates on filter", async ({ page }) => {
  122 |     const badge = page.getByText(/\d+ tasks?/i).first();
  123 |     await expect(badge).toBeVisible();
  124 |   });
  125 | });
  126 | 
  127 | test.describe("Tasks API", () => {
  128 |   let session: Awaited<ReturnType<typeof orgLoginAPI>>;
  129 | 
```