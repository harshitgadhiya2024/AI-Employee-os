export type TaskStatus = "pending" | "in_progress" | "review" | "done" | "failed";
export type Priority = "low" | "medium" | "high" | "critical";
export type AgentRole = "pm" | "backend" | "frontend" | "qa" | "security" | "reviewer" | "devops";

export interface Task {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: Priority;
  assigned_agent: AgentRole | null;
  project_id: string;
  created_at: string;
  updated_at: string;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  created_at: string;
}

export interface AgentHealth {
  name: string;
  url: string;
  status: "up" | "down";
  model?: string;
}
