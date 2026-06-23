import uuid
from typing import Any, Optional
from pydantic import BaseModel


class CodeFile(BaseModel):
    path: str
    content: str
    description: str = ""


class Diff(BaseModel):
    path: str
    diff: str
    description: str = ""


class InlineComment(BaseModel):
    path: str
    line: int
    comment: str
    severity: str = "info"  # info | warning | error


class PRReviewRequest(BaseModel):
    task_id: Optional[uuid.UUID] = None
    pr_title: str
    pr_description: str = ""
    diffs: list[Diff]
    tech_stack: dict[str, Any] = {}
    checklist: list[str] = []


class PRReviewResponse(BaseModel):
    task_id: Optional[uuid.UUID] = None
    approved: bool
    summary: str
    inline_comments: list[InlineComment] = []
    blocking_issues: list[str] = []
    warnings: list[str] = []
    suggestions: list[str] = []
    score: int = 0  # 0-100


class InlineCommentsRequest(BaseModel):
    task_id: Optional[uuid.UUID] = None
    files: list[CodeFile]
    focus: list[str] = []  # e.g. ["security", "performance", "readability"]


class InlineCommentsResponse(BaseModel):
    task_id: Optional[uuid.UUID] = None
    comments: list[InlineComment]
    summary: str = ""


class SummaryRequest(BaseModel):
    task_id: Optional[uuid.UUID] = None
    diffs: list[Diff]
    pr_title: str = ""


class SummaryResponse(BaseModel):
    task_id: Optional[uuid.UUID] = None
    summary: str
    changed_areas: list[str]
    risk_level: str  # low | medium | high


class ApprovalRequest(BaseModel):
    task_id: Optional[uuid.UUID] = None
    pr_title: str
    files: list[CodeFile]
    requirements: list[str] = []


class ApprovalResponse(BaseModel):
    task_id: Optional[uuid.UUID] = None
    approved: bool
    reason: str
    missing_requirements: list[str] = []
