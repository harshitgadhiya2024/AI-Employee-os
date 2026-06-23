const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    headers: { "Content-Type": "application/json", ...options?.headers },
    ...options,
  });
  if (!res.ok) throw new Error(`API ${path} → ${res.status}`);
  return res.json();
}

// Direct service URLs for dev (bypass gateway)
const SERVICES: Record<string, string> = {
  tasks:    "http://localhost:8002",
  auth:     "http://localhost:8001",
  memory:   "http://localhost:8003",
  exec:     "http://localhost:8005",
  notif:    "http://localhost:8006",
  slack:    "http://localhost:8007",
  pm:       "http://localhost:8011",
  backend:  "http://localhost:8012",
  frontend: "http://localhost:8013",
  qa:       "http://localhost:8014",
  security: "http://localhost:8016",
  reviewer: "http://localhost:8017",
  supervisor: "http://localhost:8010",
};

export async function svcFetch<T>(service: string, path: string, options?: RequestInit): Promise<T> {
  const base = SERVICES[service] || API;
  const res = await fetch(`${base}${path}`, {
    headers: { "Content-Type": "application/json", ...options?.headers },
    ...options,
  });
  if (!res.ok) throw new Error(`${service}${path} → ${res.status}`);
  return res.json();
}
