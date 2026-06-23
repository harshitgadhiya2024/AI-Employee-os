# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: org/settings.spec.ts >> Org Settings Page >> Organization Profile card is visible
- Location: tests/e2e/org/settings.spec.ts:19:7

# Error details

```
Error: Channel closed
```

```
Error: page.goto: Target page, context or browser has been closed
Call log:
  - navigating to "http://localhost:3000/org/settings", waiting until "load"

```

# Test source

```ts
  1  | /**
  2  |  * UI tests for Org Settings (/org/settings) and Admin Settings (/admin/settings).
  3  |  * Covers: profile card, plan card, save button, security section.
  4  |  */
  5  | import { test, expect } from "@playwright/test";
  6  | import { orgPreAuth } from "./helpers";
  7  | 
  8  | test.describe("Org Settings Page", () => {
  9  |   test.beforeEach(async ({ page }) => {
  10 |     await orgPreAuth(page);
> 11 |     await page.goto("/org/settings");
     |                ^ Error: page.goto: Target page, context or browser has been closed
  12 |     await page.waitForLoadState("networkidle");
  13 |   });
  14 | 
  15 |   test("page header renders", async ({ page }) => {
  16 |     await expect(page.getByRole("heading", { name: /organization settings/i }).first()).toBeVisible();
  17 |   });
  18 | 
  19 |   test("Organization Profile card is visible", async ({ page }) => {
  20 |     await expect(page.getByText(/Organization Profile/i).first()).toBeVisible();
  21 |     await expect(page.getByText(/Organization Name/i).first()).toBeVisible();
  22 |   });
  23 | 
  24 |   test("org name field shows current org name", async ({ page }) => {
  25 |     // Find the input inside the container that has the "Organization Name" label.
  26 |     // (The first input on the page is the header search bar, not this field.)
  27 |     const container = page.locator("div.space-y-2").filter({ hasText: "Organization Name" }).first();
  28 |     const input = container.locator("input").first();
  29 |     await expect(input).toBeVisible({ timeout: 10_000 });
  30 |     await expect(input).toHaveValue(/Playwright/i, { timeout: 10_000 });
  31 |   });
  32 | 
  33 |   test("Organization ID field is read-only", async ({ page }) => {
  34 |     await expect(page.getByText(/Organization ID/i).first()).toBeVisible();
  35 |     await expect(page.getByText(/Read-only/i).or(page.getByText(/read.only/i)).first()).toBeVisible();
  36 |   });
  37 | 
  38 |   test("Current Plan card is visible", async ({ page }) => {
  39 |     await expect(page.getByText(/Current Plan/i).first()).toBeVisible();
  40 |     await expect(page.getByText(/Pro Plan|Starter|Enterprise/i).first()).toBeVisible();
  41 |   });
  42 | 
  43 |   test("Save Changes button works", async ({ page }) => {
  44 |     const saveBtn = page.getByRole("button", { name: /save changes/i });
  45 |     await expect(saveBtn).toBeVisible();
  46 |     await saveBtn.click();
  47 |     // Toast or button state change
  48 |     await expect(
  49 |       page.getByText(/organization updated|saved/i).or(saveBtn.filter({ has: page.getByText(/saving/i) })).first()
  50 |     ).toBeVisible({ timeout: 5_000 });
  51 |   });
  52 | 
  53 |   test("Danger zone section is visible", async ({ page }) => {
  54 |     await expect(page.getByText(/danger zone/i).first()).toBeVisible();
  55 |   });
  56 | });
  57 | 
  58 | test.describe("Admin Settings Page", () => {
  59 |   test.beforeEach(async ({ page }) => {
  60 |     await orgPreAuth(page);
  61 |     await page.goto("/admin/settings");
  62 |     await page.waitForLoadState("networkidle");
  63 |   });
  64 | 
  65 |   test("settings page renders", async ({ page }) => {
  66 |     await expect(
  67 |       page.getByRole("heading", { name: /settings/i }).first()
  68 |     ).toBeVisible();
  69 |   });
  70 | });
  71 | 
  72 | test.describe("Admin Security Page", () => {
  73 |   test.beforeEach(async ({ page }) => {
  74 |     await orgPreAuth(page);
  75 |     await page.goto("/admin/security");
  76 |     await page.waitForLoadState("networkidle");
  77 |   });
  78 | 
  79 |   test("security page renders with heading", async ({ page }) => {
  80 |     await expect(
  81 |       page.getByRole("heading", { name: /security/i }).first()
  82 |     ).toBeVisible();
  83 |   });
  84 | });
  85 | 
```