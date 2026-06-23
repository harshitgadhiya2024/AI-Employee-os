# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: org/users.spec.ts >> Admin Users Page UI >> page header is correct
- Location: tests/e2e/org/users.spec.ts:15:7

# Error details

```
Error: Channel closed
```

```
Error: page.goto: Target page, context or browser has been closed
Call log:
  - navigating to "http://localhost:3000/admin/users", waiting until "load"

```

# Test source

```ts
  1   | /**
  2   |  * UI + API tests for the Admin Users management page.
  3   |  * Covers: user list, role stat cards, search, invite dialog, role change.
  4   |  */
  5   | import { test, expect } from "@playwright/test";
  6   | import { orgPreAuth, orgLoginAPI, authFetch, AUTH_URL } from "./helpers";
  7   | 
  8   | test.describe("Admin Users Page UI", () => {
  9   |   test.beforeEach(async ({ page }) => {
  10  |     await orgPreAuth(page);
> 11  |     await page.goto("/admin/users");
      |                ^ Error: page.goto: Target page, context or browser has been closed
  12  |     await page.waitForLoadState("networkidle");
  13  |   });
  14  | 
  15  |   test("page header is correct", async ({ page }) => {
  16  |     await expect(page.getByRole("heading", { name: /users/i }).first()).toBeVisible();
  17  |     await expect(page.getByText(/team members and their roles/i).or(page.getByText(/manage/i)).first()).toBeVisible();
  18  |   });
  19  | 
  20  |   test("role stat cards are rendered (Admins, Managers, Viewers)", async ({ page }) => {
  21  |     for (const role of ["admins", "managers", "viewers"]) {
  22  |       await expect(page.getByText(new RegExp(role, "i")).first()).toBeVisible();
  23  |     }
  24  |   });
  25  | 
  26  |   test("Team Members card shows at least 1 member", async ({ page }) => {
  27  |     await expect(page.getByText(/Team Members/i).first()).toBeVisible();
  28  |     // At least the current logged-in user is in the list
  29  |     const memberRow = page.locator("[class*='divide'] > div").first();
  30  |     await expect(memberRow).toBeVisible({ timeout: 10_000 });
  31  |   });
  32  | 
  33  |   test("search input filters users", async ({ page }) => {
  34  |     const search = page.getByPlaceholder(/search users/i);
  35  |     await expect(search).toBeVisible();
  36  |     await search.fill("zzzznonexistent");
  37  |     await expect(page.getByText(/no users found/i)).toBeVisible({ timeout: 5_000 });
  38  |     await search.clear();
  39  |   });
  40  | 
  41  |   test("Invite User button opens dialog", async ({ page }) => {
  42  |     await page.getByRole("button", { name: /invite user/i }).click();
  43  |     const dialog = page.getByRole("dialog");
  44  |     await expect(dialog).toBeVisible();
  45  |     await expect(dialog.getByRole("heading", { name: /invite team member/i })).toBeVisible();
  46  |   });
  47  | 
  48  |   test("invite dialog has email and role fields", async ({ page }) => {
  49  |     await page.getByRole("button", { name: /invite user/i }).click();
  50  |     const dialog = page.getByRole("dialog");
  51  |     await expect(dialog.getByPlaceholder(/colleague@company.com/i)).toBeVisible();
  52  |     await expect(dialog.getByRole("combobox").first()).toBeVisible();
  53  |   });
  54  | 
  55  |   test("invite submit is disabled when email is empty", async ({ page }) => {
  56  |     await page.getByRole("button", { name: /invite user/i }).click();
  57  |     const dialog = page.getByRole("dialog");
  58  |     const submit = dialog.getByRole("button", { name: /send invite/i });
  59  |     await expect(submit).toBeDisabled();
  60  |     // Filling email enables it
  61  |     await dialog.getByPlaceholder(/colleague@company.com/i).fill("someone@example.com");
  62  |     await expect(submit).toBeEnabled();
  63  |   });
  64  | 
  65  |   test("invite flow sends invite via API", async ({ page }) => {
  66  |     const ts = Date.now();
  67  |     await page.getByRole("button", { name: /invite user/i }).click();
  68  |     const dialog = page.getByRole("dialog");
  69  |     await dialog.getByPlaceholder(/colleague@company.com/i).fill(`invited+${ts}@example.com`);
  70  |     await dialog.getByRole("button", { name: /send invite/i }).click();
  71  |     // Toast or dialog close indicates success
  72  |     await expect(dialog).not.toBeVisible({ timeout: 10_000 });
  73  |   });
  74  | 
  75  |   test("current user is visible in the members list", async ({ page }) => {
  76  |     await expect(page.getByText(/playwright@test.example.com/i).first()).toBeVisible({ timeout: 10_000 });
  77  |   });
  78  | 
  79  |   test("user row has role selector dropdown", async ({ page }) => {
  80  |     // Each user row has a role combobox
  81  |     const selects = page.getByRole("combobox");
  82  |     const count = await selects.count();
  83  |     expect(count).toBeGreaterThanOrEqual(1);
  84  |   });
  85  | 
  86  |   test("user row has action dropdown (⋮ menu)", async ({ page }) => {
  87  |     const moreBtn = page.getByRole("button").filter({ has: page.locator("[class*='MoreVertical'], svg") }).first();
  88  |     if (await moreBtn.count()) {
  89  |       await moreBtn.click();
  90  |       await expect(page.getByRole("menuitem", { name: /view profile/i }).or(page.getByRole("menuitem").first())).toBeVisible();
  91  |     }
  92  |   });
  93  | });
  94  | 
  95  | test.describe("Admin Users API", () => {
  96  |   let session: Awaited<ReturnType<typeof orgLoginAPI>>;
  97  | 
  98  |   test.beforeAll(async () => {
  99  |     session = await orgLoginAPI();
  100 |   });
  101 | 
  102 |   test("GET /users/org returns current org's users", async () => {
  103 |     const res = await authFetch("/users/org", session);
  104 |     expect(res.ok()).toBeTruthy();
  105 |     const users = await res.json();
  106 |     expect(Array.isArray(users)).toBeTruthy();
  107 |     expect(users.some((u: any) => u.email === session.user.email)).toBeTruthy();
  108 |   });
  109 | 
  110 |   test("POST /users/invite — valid invite returns 200/201", async () => {
  111 |     const ts = Date.now();
```