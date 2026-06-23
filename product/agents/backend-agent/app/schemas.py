import uuid
from typing import Any, Optional
from pydantic import BaseModel


class GeneratedFile(BaseModel):
    path: str
    content: str
    description: str = ""


class ExecuteRequest(BaseModel):
    task_id: uuid.UUID
    project_id: uuid.UUID
    title: str
    description: str
    tech_stack: dict[str, Any] = {}
    context: dict[str, Any] = {}
    codebase_snippets: list[str] = []
    auto_commit: bool = False  # commit to GitHub when done


class ExecuteResponse(BaseModel):
    task_id: uuid.UUID
    status: str          # generating | healing | done | failed
    iteration: int
    files: list[GeneratedFile]
    summary: str
    dependencies: list[str]
    test_command: str
    notes: str
    review: Optional[dict[str, Any]] = None


class HealRequest(BaseModel):
    task_id: uuid.UUID
    project_id: uuid.UUID
    title: str
    description: str
    previous_files: list[GeneratedFile]
    execution_output: str
    iteration: int


class ReviewRequest(BaseModel):
    task_id: uuid.UUID
    title: str
    files: list[GeneratedFile]
