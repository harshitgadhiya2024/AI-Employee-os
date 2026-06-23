import uuid
from typing import Any, Optional
from pydantic import BaseModel


class SourceFile(BaseModel):
    path: str
    content: str


class TestFile(BaseModel):
    path: str
    content: str
    description: str = ""


class UnitTestRequest(BaseModel):
    task_id: Optional[uuid.UUID] = None
    title: str
    description: str
    source_files: list[SourceFile]
    tech_stack: dict[str, Any] = {}
    context: dict[str, Any] = {}
    run_in_sandbox: bool = False  # execute tests via execution-service


class IntegrationTestRequest(BaseModel):
    task_id: Optional[uuid.UUID] = None
    title: str
    description: str
    endpoints: list[dict[str, Any]] = []
    tech_stack: dict[str, Any] = {}
    base_url: str = "http://localhost:8000"


class E2ETestRequest(BaseModel):
    task_id: Optional[uuid.UUID] = None
    title: str
    steps: list[str]
    outcomes: list[str]
    base_url: str = "http://localhost:8000"


class TestGenerationResponse(BaseModel):
    task_id: Optional[uuid.UUID] = None
    test_files: list[TestFile]
    requirements: list[str]
    run_command: str
    coverage_areas: list[str]
    notes: str
    execution_result: Optional[dict[str, Any]] = None  # populated if run_in_sandbox=True


class BugReportRequest(BaseModel):
    task_id: Optional[uuid.UUID] = None
    failed_tests: list[str]
    error_output: str
    source_code: str


class BugReport(BaseModel):
    title: str
    severity: str
    root_cause: str
    affected_file: str
    suggested_fix: str
    line_numbers: list[int] = []


class BugReportResponse(BaseModel):
    bugs: list[BugReport]
    summary: str
    priority_fix: str
