import { getSAToken, clearSASession } from "./superadmin-auth";

const AUTH_URL = process.env.NEXT_PUBLIC_AUTH_URL || "http://localhost:8001";

export async function saFetch<T = unknown>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getSAToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(token && { Authorization: `Bearer ${token}` }),
    ...(options.headers as Record<string, string>),
  };
  const res = await fetch(`${AUTH_URL}${path}`, { ...options, headers });
  if (res.status === 401) {
    clearSASession();
    if (typeof window !== "undefined") window.location.href = "/superadmin/login";
    throw new Error("Unauthorized");
  }
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || `HTTP ${res.status}`);
  }
  return res.json();
}

export const saApi = {
  // Auth — raw fetch so 401 does not trigger a redirect loop on the login page itself
  login: async (email: string, password: string): Promise<{ access_token: string; expires_in: number; admin: any }> => {
    const res = await fetch(`${AUTH_URL}/superadmin/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: "Invalid credentials" }));
      throw new Error(err.detail || "Invalid credentials");
    }
    return res.json();
  },
  me: () => saFetch<any>("/superadmin/me"),

  // Stats
  stats: () => saFetch<any>("/superadmin/stats"),

  // Organizations
  organizations: () => saFetch<any[]>("/superadmin/organizations"),
  getOrg: (id: string) => saFetch<any>(`/superadmin/organizations/${id}`),
  getOrgUsers: (id: string) => saFetch<any[]>(`/superadmin/organizations/${id}/users`),
  suspendOrg: (id: string, reason?: string) =>
    saFetch<any>(`/superadmin/organizations/${id}/suspend`, {
      method: "PATCH", body: JSON.stringify({ reason }),
    }),
  activateOrg: (id: string) =>
    saFetch<any>(`/superadmin/organizations/${id}/activate`, { method: "PATCH" }),
  updateOrgPlan: (id: string, plan: string) =>
    saFetch<any>(`/superadmin/organizations/${id}/plan`, {
      method: "PATCH", body: JSON.stringify({ plan }),
    }),
  deleteOrg: (id: string) =>
    saFetch<any>(`/superadmin/organizations/${id}`, { method: "DELETE" }),

  // Team
  team: () => saFetch<any[]>("/superadmin/team"),
  createTeamMember: (data: { email: string; password: string; full_name?: string; role: string }) =>
    saFetch<any>("/superadmin/team", { method: "POST", body: JSON.stringify(data) }),
  updateTeamMember: (id: string, data: { full_name?: string; role?: string; is_active?: boolean }) =>
    saFetch<any>(`/superadmin/team/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  deleteTeamMember: (id: string) =>
    saFetch<any>(`/superadmin/team/${id}`, { method: "DELETE" }),
};
