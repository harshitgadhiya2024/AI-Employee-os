import uuid
from typing import Optional, List

from pydantic import BaseModel


class FileInput(BaseModel):
    path: str
    content: str


class RunRequest(BaseModel):
    files: List[FileInput] = []
    command: str = "echo hello"
    image: Optional[str] = None
    timeout: int = 120
    job_id: Optional[uuid.UUID] = None
    task_id: Optional[uuid.UUID] = None
    org_id: Optional[uuid.UUID] = None


class RunResult(BaseModel):
    job_id: uuid.UUID
    exit_code: int
    stdout: str
    stderr: str
    success: bool
    duration_ms: int
    command: str = ""
    image: str = ""


class JobStatus(BaseModel):
    job_id: uuid.UUID
    status: str
    exit_code: Optional[int] = None
    stdout: str = ""
    stderr: str = ""
    duration_ms: Optional[int] = None


class CloneRepoRequest(BaseModel):
    org_id: uuid.UUID
    project_id: uuid.UUID
    repo_url: str
    branch: str = "main"


class CloneRepoResult(BaseModel):
    success: bool
    workspace_path: str
    branch: str
    message: str = ""
