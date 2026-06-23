import { Page, expect } from "@playwright/test";

export const ORG_EMAIL    = "playwright@test.example.com";
export const ORG_PASSWORD = "PlaywrightTest@1";
export const AUTH_URL     = "http://localhost:8001";
export const TASK_URL     = "http://localhost:8002";
export const APP_URL      = "http://localhost:3000";

export interface OrgSession {
  access_token: string;
  user: {
    id: string;
    email: string;
    name: string | null;
    role: string;
    org_id: string;
    org_name: string;
    org_slug: string;
  };
}

/** Login via API, return full session. */
export async function orgLoginAPI(
  email = ORG_EMAIL,
  password = ORG_PASSWORD
): Promise<OrgSession> {
  const res = await fetch(`${AUTH_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(`Org login failed (${res.status}): ${JSON.stringify(err)}`);
  }
  return res.json();
}

/** Set org session cookies so the browser is pre-authenticated. */
export async function setOrgSession(page: Page, session: OrgSession) {
  const user = {
    id: session.user.id,
    email: session.user.email,
    name: session.user.name || "",
    role: session.user.role,
    org_id: session.user.org_id,
    org_name: session.user.org_name,
  };
  await page.context().addCookies([
    {
      name: "ae_access_token",
      value: session.access_token,
      domain: "localhost",
      path: "/",
    },
    {
      name: "ae_org_id",
      value: session.user.org_id,
      domain: "localhost",
      path: "/",
    },
    {
      name: "ae_user",
      value: encodeURIComponent(JSON.stringify(user)),
      domain: "localhost",
      path: "/",
    },
  ]);
}

/** Full login via the UI and land on /dashboard. */
export async function orgLoginUI(page: Page, email = ORG_EMAIL, password = ORG_PASSWORD) {
  await page.goto("/auth/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: /sign in/i }).click();
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 15_000 });
}

/** Pre-authenticate via cookie injection (faster than UI login). */
export async function orgPreAuth(page: Page) {
  const session = await orgLoginAPI();
  await setOrgSession(page, session);
}

/** Wraps a native fetch Response to have .ok() as a method (matching Playwright APIResponse interface). */
function wrapResponse(res: Response) {
  return {
    ok: () => res.ok,
    status: () => res.status,
    json: () => res.json(),
    text: () => res.text(),
    _raw: res,
  };
}

/** Make an authenticated request to the auth-service. */
export async function authFetch(path: string, session: OrgSession, options: RequestInit = {}) {
  const res = await fetch(`${AUTH_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${session.access_token}`,
      "x-org-id": session.user.org_id,
      ...(options.headers as Record<string, string> || {}),
    },
  });
  return wrapResponse(res);
}

/** Make an authenticated request to the task-service. */
export async function taskFetch(path: string, session: OrgSession, options: RequestInit = {}) {
  const res = await fetch(`${TASK_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${session.access_token}`,
      "x-org-id": session.user.org_id,
      ...(options.headers as Record<string, string> || {}),
    },
  });
  return wrapResponse(res);
}
