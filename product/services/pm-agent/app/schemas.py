import uuid
from typing import Any, Optional, Union
from pydantic import BaseModel


# ── Existing schemas ──────────────────────────────────────────────────────────

class BreakdownRequest(BaseModel):
    project_id: uuid.UUID
    title: str
    description: str
    tech_stack: dict[str, Any] = {}
    context: dict[str, Any] = {}


class SubTask(BaseModel):
    title: str
    description: str
    role: str        # backend | frontend | qa | devops | security | reviewer
    priority: str = "medium"
    complexity: str = "m"
    depends_on: list[Union[int, str]] = []


class BreakdownResponse(BaseModel):
    project_id: uuid.UUID
    original_title: str
    subtasks: list[SubTask]
    clarification_needed: bool
    clarification_questions: list[str]
    estimated_total_hours: float


class ClarificationRequest(BaseModel):
    project_id: uuid.UUID
    task_description: str
    answers: dict[str, str] = {}
    context: dict[str, Any] = {}


class ClarificationResponse(BaseModel):
    questions: list[str]
    ready_to_proceed: bool
    refined_description: Optional[str] = None


class PRDRequest(BaseModel):
    project_id: uuid.UUID
    feature_title: str
    raw_requirements: str
    tech_stack: dict[str, Any] = {}


class PRDResponse(BaseModel):
    project_id: uuid.UUID
    feature_title: str
    prd: str
    acceptance_criteria: list[str]
    out_of_scope: list[str]


# ── New: execute-task schemas ─────────────────────────────────────────────────

class ExecuteTaskRequest(BaseModel):
    project_id: uuid.UUID
    task_id: Optional[uuid.UUID] = None
    title: str
    description: str
    github_repo: Optional[str] = None   # owner/repo; auto-detected if not provided
    branch_name: Optional[str] = None   # auto-generated from task title if not provided
    context: dict[str, Any] = {}


class ExecuteTaskResponse(BaseModel):
    task_id: Optional[uuid.UUID]
    task_type: str
    status: str                          # "completed" | "partial" | "no_github"
    document: str                        # the generated Markdown document
    branch_name: Optional[str] = None
    pr_url: Optional[str] = None
    pr_number: Optional[int] = None
    message: str = ""
