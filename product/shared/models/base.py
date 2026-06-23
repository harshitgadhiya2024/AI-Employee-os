"""Shared Pydantic models used across all microservices."""

from __future__ import annotations

import uuid
from datetime import datetime
from enum import Enum
from typing import Any, Optional

from pydantic import BaseModel, Field


# ─── Enums ────────────────────────────────────────────────────────────────────

class TaskStatus(str, Enum):
    BACKLOG = "backlog"
    ASSIGNED = "assigned"
    IN_PROGRESS = "in_progress"
    AWAITING_APPROVAL = "awaiting_approval"
    QA = "qa"
    DONE = "done"
    BLOCKED = "blocked"
    FAILED = "failed"


class TaskPriority(str, Enum):
    CRITICAL = "critical"
    HIGH = "high"
    MEDIUM = "medium"
    LOW = "low"


class TaskComplexity(str, Enum):
    S = "s"
    M = "m"
    L = "l"
    XL = "xl"


class AgentRole(str, Enum):
    PM = "pm"
    BACKEND = "backend"
    FRONTEND = "frontend"
    QA = "qa"
    DEVOPS = "devops"
    SECURITY = "security"
    REVIEWER = "reviewer"
    SUPERVISOR = "supervisor"


class AgentStatus(str, Enum):
    IDLE = "idle"
    BUSY = "busy"
    BLOCKED = "blocked"
    PAUSED = "paused"


class ApprovalStatus(str, Enum):
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"
    EXPIRED = "expired"


class LogType(str, Enum):
    COMMAND = "command"
    LLM_CALL = "llm_call"
    TOOL_CALL = "tool_call"
    ERROR = "error"
    INFO = "info"
    APPROVAL_REQUEST = "approval_request"
    FILE_WRITE = "file_write"


class MemoryScope(str, Enum):
    WORKING = "working"
    PROJECT = "project"
    COMPANY = "company"


# ─── Base Response ─────────────────────────────────────────────────────────────

class APIResponse(BaseModel):
    success: bool = True
    message: str = "OK"
    data: Any = None


class ErrorResponse(BaseModel):
    success: bool = False
    error: str
    detail: Optional[str] = None


# ─── Task models ───────────────────────────────────────────────────────────────

class TaskBase(BaseModel):
    title: str
    description: Optional[str] = None
    priority: TaskPriority = TaskPriority.MEDIUM
    complexity: Optional[TaskComplexity] = None
    external_id: Optional[str] = None


class TaskCreate(TaskBase):
    project_id: uuid.UUID
    assigned_agent_id: Optional[uuid.UUID] = None
    parent_task_id: Optional[uuid.UUID] = None


class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    status: Optional[TaskStatus] = None
    priority: Optional[TaskPriority] = None
    complexity: Optional[TaskComplexity] = None
    assigned_agent_id: Optional[uuid.UUID] = None
    github_branch: Optional[str] = None
    github_pr_url: Optional[str] = None
    github_pr_number: Optional[int] = None


class Task(TaskBase):
    id: uuid.UUID
    org_id: uuid.UUID
    project_id: uuid.UUID
    status: TaskStatus = TaskStatus.BACKLOG
    assigned_agent_id: Optional[uuid.UUID] = None
    parent_task_id: Optional[uuid.UUID] = None
    github_branch: Optional[str] = None
    github_pr_url: Optional[str] = None
    github_pr_number: Optional[int] = None
    created_by: Optional[uuid.UUID] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# ─── Agent models ──────────────────────────────────────────────────────────────

class AgentBase(BaseModel):
    role: AgentRole
    name: str


class AgentCreate(AgentBase):
    project_id: Optional[uuid.UUID] = None
    model_config_: dict = Field(default_factory=dict, alias="model_config")


class Agent(AgentBase):
    id: uuid.UUID
    org_id: uuid.UUID
    project_id: Optional[uuid.UUID] = None
    status: AgentStatus = AgentStatus.IDLE
    current_task_id: Optional[uuid.UUID] = None
    tasks_completed: int = 0
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# ─── Approval models ───────────────────────────────────────────────────────────

class ApprovalRequest(BaseModel):
    task_id: uuid.UUID
    agent_id: uuid.UUID
    question: str
    context: dict = Field(default_factory=dict)
    options: Optional[list[dict]] = None


class ApprovalResponse(BaseModel):
    approval_id: uuid.UUID
    status: ApprovalStatus
    response: Optional[str] = None


class Approval(BaseModel):
    id: uuid.UUID
    task_id: uuid.UUID
    agent_id: uuid.UUID
    question: str
    context: dict
    options: Optional[list[dict]] = None
    status: ApprovalStatus = ApprovalStatus.PENDING
    response: Optional[str] = None
    requested_at: datetime
    responded_at: Optional[datetime] = None
    expires_at: Optional[datetime] = None

    class Config:
        from_attributes = True


# ─── Task Log models ───────────────────────────────────────────────────────────

class TaskLogEntry(BaseModel):
    task_id: uuid.UUID
    agent_id: Optional[uuid.UUID] = None
    log_type: LogType
    content: dict
    token_usage: dict = Field(default_factory=dict)
    duration_ms: Optional[int] = None


# ─── Memory models ─────────────────────────────────────────────────────────────

class MemoryEntry(BaseModel):
    org_id: uuid.UUID
    project_id: Optional[uuid.UUID] = None
    scope: MemoryScope
    key: str
    value: dict
    source_task_id: Optional[uuid.UUID] = None


class MemoryQuery(BaseModel):
    query: str
    scope: MemoryScope
    project_id: Optional[uuid.UUID] = None
    top_k: int = 5


# ─── Event / Message Queue models ─────────────────────────────────────────────

class AgentEvent(BaseModel):
    event_type: str          # task.assigned | task.started | task.completed | approval.needed | ...
    task_id: Optional[uuid.UUID] = None
    agent_id: Optional[uuid.UUID] = None
    org_id: Optional[uuid.UUID] = None
    payload: dict = Field(default_factory=dict)
    timestamp: datetime = Field(default_factory=datetime.utcnow)
