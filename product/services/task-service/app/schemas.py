import uuid
from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel


# ─── Project ──────────────────────────────────────────────────────────────────

class ProjectCreate(BaseModel):
    name: str
    description: Optional[str] = None
    github_repo_url: Optional[str] = None
    github_repo_full_name: Optional[str] = None
    default_branch: str = "main"

class ProjectOut(BaseModel):
    id: uuid.UUID
    org_id: uuid.UUID
    name: str
    description: Optional[str] = None
    github_repo_url: Optional[str] = None
    github_repo_full_name: Optional[str] = None
    default_branch: str
    setup_status: str = "pending"
    workspace_path: Optional[str] = None
    setup_message: Optional[str] = None
    tech_stack: dict
    is_active: bool
    task_count: int = 0
    running_task_count: int = 0
    created_at: datetime
    class Config:
        from_attributes = True

class ProjectUpdate(BaseModel):
    name: Optional[str] = None
    github_repo_url: Optional[str] = None
    tech_stack: Optional[dict] = None
    agent_config: Optional[dict] = None


# ─── Agent ────────────────────────────────────────────────────────────────────

class AgentCreate(BaseModel):
    role: str
    name: str
    project_id: Optional[uuid.UUID] = None

class AgentOut(BaseModel):
    id: uuid.UUID
    org_id: uuid.UUID
    role: str
    name: str
    status: str
    current_task_id: Optional[uuid.UUID]
    tasks_completed: int
    created_at: datetime
    class Config:
        from_attributes = True

class AgentStatusUpdate(BaseModel):
    status: str
    current_task_id: Optional[uuid.UUID] = None


# ─── Task ─────────────────────────────────────────────────────────────────────

class TaskCreate(BaseModel):
    project_id: uuid.UUID
    title: str
    description: Optional[str] = None
    priority: str = "medium"
    complexity: Optional[str] = None
    external_id: Optional[str] = None
    parent_task_id: Optional[uuid.UUID] = None
    assigned_agent_id: Optional[uuid.UUID] = None
    assigned_agent: Optional[str] = None   # e.g. "pm", "backend", "frontend"
    status: Optional[str] = None           # optional override; default is "backlog"

class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    status: Optional[str] = None
    priority: Optional[str] = None
    complexity: Optional[str] = None
    assigned_agent_id: Optional[uuid.UUID] = None
    assigned_agent: Optional[str] = None
    github_branch: Optional[str] = None
    github_pr_url: Optional[str] = None
    github_pr_number: Optional[int] = None

class TaskOut(BaseModel):
    id: uuid.UUID
    org_id: uuid.UUID
    project_id: uuid.UUID
    title: str
    description: Optional[str]
    status: str
    priority: str
    complexity: Optional[str]
    assigned_agent_id: Optional[uuid.UUID]
    assigned_agent: Optional[str]
    github_branch: Optional[str]
    github_pr_url: Optional[str]
    github_pr_number: Optional[int]
    external_id: Optional[str]
    parent_task_id: Optional[uuid.UUID]
    started_at: Optional[datetime]
    completed_at: Optional[datetime]
    created_at: datetime
    updated_at: datetime
    class Config:
        from_attributes = True


# ─── Task Log ─────────────────────────────────────────────────────────────────

class TaskLogCreate(BaseModel):
    agent_id: Optional[uuid.UUID] = None
    log_type: str
    content: dict
    token_usage: dict = {}
    duration_ms: Optional[int] = None

class TaskLogOut(BaseModel):
    id: uuid.UUID
    task_id: uuid.UUID
    agent_id: Optional[uuid.UUID]
    log_type: str
    content: dict
    duration_ms: Optional[int]
    created_at: datetime
    class Config:
        from_attributes = True


# ─── Approval ─────────────────────────────────────────────────────────────────

class ApprovalCreate(BaseModel):
    agent_id: Optional[uuid.UUID] = None
    question: str
    context: dict = {}
    options: Optional[list] = None

class ApprovalRespond(BaseModel):
    status: str    # approved | rejected
    response: Optional[str] = None

class ApprovalOut(BaseModel):
    id: uuid.UUID
    task_id: uuid.UUID
    agent_id: Optional[uuid.UUID]
    question: str
    context: dict
    options: Optional[list]
    status: str
    response: Optional[str]
    requested_at: datetime
    responded_at: Optional[datetime]
    expires_at: Optional[datetime]
    class Config:
        from_attributes = True


# ─── Task Messages (chat) ─────────────────────────────────────────────────────

class TaskMessageCreate(BaseModel):
    sender_type: str                    # "agent" | "human"
    sender_name: str                    # display name
    message_type: str = "message"       # message|question|pr_update|status_update
    content: str
    meta: dict = {}

class TaskMessageOut(BaseModel):
    id: uuid.UUID
    task_id: uuid.UUID
    org_id: uuid.UUID
    sender_type: str
    sender_name: str
    message_type: str
    content: str
    meta: dict
    created_at: datetime
    class Config:
        from_attributes = True


# ─── Kanban board ─────────────────────────────────────────────────────────────

class KanbanBoard(BaseModel):
    backlog: List[TaskOut] = []
    todo: List[TaskOut] = []
    planning: List[TaskOut] = []
    in_progress: List[TaskOut] = []
    review: List[TaskOut] = []
    done: List[TaskOut] = []
