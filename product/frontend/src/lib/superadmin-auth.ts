"use client";

import Cookies from "js-cookie";

const SA_TOKEN_KEY  = "ae_sa_token";
const SA_ADMIN_KEY  = "ae_sa_admin";

export interface SuperAdminUser {
  id: string;
  email: string;
  full_name: string | null;
  role: "owner" | "support" | "billing" | "readonly";
  is_active: boolean;
}

export const SA_ROLE_LABELS: Record<SuperAdminUser["role"], string> = {
  owner:    "Owner",
  support:  "Support",
  billing:  "Billing",
  readonly: "Read-Only",
};

export const SA_ROLE_PERMISSIONS: Record<SuperAdminUser["role"], string[]> = {
  owner:    ["*"],
  support:  ["view_orgs", "manage_orgs", "view_users"],
  billing:  ["view_orgs", "manage_plans"],
  readonly: ["view_orgs", "view_users"],
};

export function getSAToken(): string | undefined {
  return Cookies.get(SA_TOKEN_KEY);
}

export function getSAUser(): SuperAdminUser | null {
  const raw = Cookies.get(SA_ADMIN_KEY);
  if (!raw) return null;
  try { return JSON.parse(decodeURIComponent(raw)); } catch { return null; }
}

export function setSASession(token: string, admin: SuperAdminUser) {
  Cookies.set(SA_TOKEN_KEY, token, { expires: 1, sameSite: "lax" });
  Cookies.set(SA_ADMIN_KEY, encodeURIComponent(JSON.stringify(admin)), { expires: 1, sameSite: "lax" });
}

export function clearSASession() {
  Cookies.remove(SA_TOKEN_KEY);
  Cookies.remove(SA_ADMIN_KEY);
}

export function isSAAuthenticated(): boolean {
  return Boolean(getSAToken());
}

export function saHasPermission(admin: SuperAdminUser | null, perm: string): boolean {
  if (!admin) return false;
  const perms = SA_ROLE_PERMISSIONS[admin.role] || [];
  return perms.includes("*") || perms.includes(perm);
}
