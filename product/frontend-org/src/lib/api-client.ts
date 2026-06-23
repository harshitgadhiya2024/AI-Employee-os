import { getToken, getOrgId, clearSession } from "./auth";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
const AUTH_BASE = `${API_URL}/api/v1/auth`;
const USERS_BASE = `${API_URL}/api/v1/users`;
const TASK_BASE = `${API_URL}/api/v1`;
const SUPERVISOR_BASE = `${API_URL}/api/v1/agents/supervisor`;
const PM_BASE = `${API_URL}/api/v1/agents/pm`;
const NOTIF_BASE = `${API_URL}/api/v1/notifications`;
const SECURITY_BASE = `${API_URL}/api/v1/agents/security`;
const GITHUB_URL = `${API_URL}/api/v1/github`;

export { API_URL, TASK_BASE as TASK_URL, SUPERVISOR_BASE as SUPERVISOR_URL, SECURITY_BASE as SECURITY_URL, AUTH_BASE as AUTH_URL };

export async function apiFetch<T = unknown>(
  baseUrl: string,
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken();
  const orgId = getOrgId();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(token && { Authorization: `Bearer ${token}` }),
    ...(orgId && { "x-org-id": orgId }),
    ...(options.headers as Record<string, string>),
  };
  const res = await fetch(`${baseUrl}${path}`, { ...options, headers });
  if (res.status === 401) {
    clearSession();
    if (typeof window !== "undefined") window.location.href = "/auth/login";
    throw new Error("Unauthorized");
  }
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    const detail = err.detail;
    const message = Array.isArray(detail)
      ? detail.map((d: { msg?: string }) => d.msg).filter(Boolean).join(", ")
      : typeof detail === "string"
        ? detail
        : detail
          ? JSON.stringify(detail)
          : `HTTP ${res.status}`;
    throw new Error(message);
  }
  if (res.status === 204) {
    return undefined as T;
  }
  const text = await res.text();
  if (!text) {
    return undefined as T;
  }
  return JSON.parse(text) as T;
}

// ── Auth API ──────────────────────────────────────────────────────────────────
export const authApi = {
  login: async (email: string, password: string): Promise<{ access_token: string; refresh_token: string; expires_in: number; user: { id: string; email: string; name: string | null; role: string; org_id: string; org_name: string; org_slug: string } }> => {
    const res = await fetch(`${AUTH_BASE}/login`, {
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

  register: async (full_name: string, email: string, password: string, org_name: string, org_slug: string): Promise<{ access_token: string; refresh_token: string; expires_in: number; user: any }> => {
    const res = await fetch(`${AUTH_BASE}/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ full_name, email, password, org_name, org_slug }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: "Registration failed" }));
      throw new Error(err.detail || "Registration failed");
    }
    return res.json();
  },

  me: () => apiFetch<any>(USERS_BASE, "/me"),

  users: () => apiFetch<any[]>(USERS_BASE, "/org"),

  inviteUser: (data: { email: string; role: string }) =>
    apiFetch<any>(USERS_BASE, "/invite", { method: "POST", body: JSON.stringify(data) }),

  updateUserRole: (userId: string, role: string) =>
    apiFetch<any>(USERS_BASE, `/${userId}/role`, {
      method: "PATCH", body: JSON.stringify({ role }),
    }),
};

// ── Task API ──────────────────────────────────────────────────────────────────
export const taskApi = {
  projects: () => apiFetch<any[]>(TASK_BASE, "/projects"),
  createProject: (data: any) =>
    apiFetch<any>(TASK_BASE, "/projects", { method: "POST", body: JSON.stringify(data) }),
  deleteProject: (id: string) =>
    apiFetch<void>(TASK_BASE, `/projects/${id}`, { method: "DELETE" }),
  tasks: (projectId?: string, status?: string) => {
    const q = new URLSearchParams();
    if (projectId) q.set("project_id", projectId);
    if (status) q.set("status", status);
    return apiFetch<any[]>(TASK_BASE, `/tasks?${q}`);
  },
  createTask: (data: any) =>
    apiFetch<any>(TASK_BASE, "/tasks", { method: "POST", body: JSON.stringify(data) }),
  updateTask: (id: string, data: any) =>
    apiFetch<any>(TASK_BASE, `/tasks/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  taskLogs: (id: string) => apiFetch<any[]>(TASK_BASE, `/tasks/${id}/logs`),
  kanban: (projectId: string) => apiFetch<any>(TASK_BASE, `/tasks/kanban/${projectId}`),
  agents: () => apiFetch<any[]>(TASK_BASE, "/platform-agents"),
  getTask: (id: string) => apiFetch<any>(TASK_BASE, `/tasks/${id}`),
  messages: (taskId: string) => apiFetch<any[]>(TASK_BASE, `/tasks/${taskId}/messages`),
  postMessage: (taskId: string, data: {
    sender_type: string;
    sender_name: string;
    message_type?: string;
    content: string;
    meta?: Record<string, unknown>;
  }) => apiFetch<any>(TASK_BASE, `/tasks/${taskId}/messages`, { method: "POST", body: JSON.stringify(data) }),
};

// ── Supervisor API ─────────────────────────────────────────────────────────────
export const supervisorApi = {
  agents: () => apiFetch<any[]>(SUPERVISOR_BASE, "/agents"),
};

// ── PM API ────────────────────────────────────────────────────────────────────
export const pmApi = {
  breakdown: (data: any) =>
    apiFetch<any>(PM_BASE, "/breakdown-and-create-tasks", {
      method: "POST", body: JSON.stringify(data),
    }),
};

// ── Notification API ──────────────────────────────────────────────────────────
export const notifApi = {
  inbox: (userId: string) => apiFetch<any>(NOTIF_BASE, `/in-app/${userId}`),
};

// ── GitHub / MCP API ──────────────────────────────────────────────────────────
export interface GitHubInstallation {
  id: string;
  org_id: string;
  github_account_login: string;
  github_account_type: string;
  created_at: string;
}

export interface GitHubInstallationStatus {
  connected: boolean;
  installation?: GitHubInstallation;
}

export const githubApi = {
  status: () => apiFetch<GitHubInstallationStatus>(GITHUB_URL, "/installations/status"),

  connectUrl: () => apiFetch<{ url: string; app_slug: string }>(GITHUB_URL, "/installations/connect-url"),

  completeOAuth: (code: string, state: string) =>
    apiFetch<GitHubInstallation>(GITHUB_URL, "/oauth/complete", {
      method: "POST",
      body: JSON.stringify({ code, state }),
    }),

  disconnect: () =>
    apiFetch<void>(GITHUB_URL, "/installations", { method: "DELETE" }),

  accessibleRepos: () =>
    apiFetch<AccessibleGitHubRepo[]>(GITHUB_URL, "/repos/accessible"),
};

export interface AccessibleGitHubRepo {
  id: number;
  full_name: string;
  private: boolean;
  default_branch: string;
  description?: string | null;
  html_url: string;
  language?: string | null;
  updated_at?: string | null;
}
