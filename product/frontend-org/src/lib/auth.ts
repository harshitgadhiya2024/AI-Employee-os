"use client";

import Cookies from "js-cookie";

const TOKEN_KEY = "ae_access_token";
const ORG_KEY = "ae_org_id";
const USER_KEY = "ae_user";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: "owner" | "admin" | "manager" | "viewer";
  org_id: string;
  org_name: string;
}

export function getToken(): string | undefined {
  return Cookies.get(TOKEN_KEY);
}

export function getOrgId(): string | undefined {
  return Cookies.get(ORG_KEY);
}

export function getUser(): AuthUser | null {
  const raw = Cookies.get(USER_KEY);
  if (!raw) return null;
  try { return JSON.parse(decodeURIComponent(raw)); } catch { return null; }
}

export function setSession(token: string, user: AuthUser) {
  Cookies.set(TOKEN_KEY, token, { expires: 7, sameSite: "lax" });
  Cookies.set(ORG_KEY, user.org_id, { expires: 7, sameSite: "lax" });
  Cookies.set(USER_KEY, encodeURIComponent(JSON.stringify(user)), { expires: 7, sameSite: "lax" });
}

export function clearSession() {
  Cookies.remove(TOKEN_KEY);
  Cookies.remove(ORG_KEY);
  Cookies.remove(USER_KEY);
}

export function isAuthenticated(): boolean {
  return Boolean(getToken());
}
