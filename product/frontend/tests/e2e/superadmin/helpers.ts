import { Page, expect } from "@playwright/test";

export const SA_EMAIL    = "harshitgadhiya8980@gmail.com";
export const SA_PASSWORD = "Har@#0401";
export const AUTH_URL    = "http://localhost:8001";
export const APP_URL     = "http://localhost:3000";

/** Login via the UI and return to the dashboard. */
export async function saLoginUI(page: Page) {
  await page.goto("/superadmin/login");
  await page.getByLabel("Email").fill(SA_EMAIL);
  await page.getByLabel("Password").fill(SA_PASSWORD);
  await page.getByRole("button", { name: /sign in/i }).click();
  await expect(page).toHaveURL(/\/superadmin\/dashboard/, { timeout: 15_000 });
}

/** Login via API, return the token. */
export async function saLoginAPI(): Promise<string> {
  const res = await fetch(`${AUTH_URL}/superadmin/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: SA_EMAIL, password: SA_PASSWORD }),
  });
  if (!res.ok) throw new Error(`SA login failed: ${res.status}`);
  const data = await res.json();
  return data.access_token;
}

/** Set superadmin session cookie so browser is pre-authenticated. */
export async function setSASessionCookie(page: Page, token: string, admin: object) {
  await page.context().addCookies([
    { name: "ae_sa_token",  value: token,                                      domain: "localhost", path: "/" },
    { name: "ae_sa_admin",  value: encodeURIComponent(JSON.stringify(admin)),  domain: "localhost", path: "/" },
  ]);
}
