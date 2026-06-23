import uuid
from typing import Any, Literal, Optional
from pydantic import BaseModel


AgentName = Literal["pm", "backend", "frontend", "qa", "security", "reviewer"]


class OrchestrationStep(BaseModel):
    agent: AgentName
    action: str          # endpoint path suffix, e.g. "breakdown", "execute", "unit-tests"
    description: str
    depends_on: list[int] = []  # indexes of steps that must complete first


class OrchestrationPlan(BaseModel):
    steps: list[OrchestrationStep]
    rationale: str


class StepResult(BaseModel):
    step_index: int
    agent: str
    action: str
    status: Literal["success", "failed", "skipped"]
    result: Any = None
    error: Optional[str] = None


class OrchestrateRequest(BaseModel):
    task_id: Optional[uuid.UUID] = None
    title: str
    description: str
    tech_stack: dict[str, Any] = {}
    requirements: list[str] = []
    scope: list[AgentName] = ["pm", "backend", "qa", "security", "reviewer"]


class OrchestrateResponse(BaseModel):
    task_id: Optional[uuid.UUID] = None
    plan: OrchestrationPlan
    results: list[StepResult]
    overall_status: Literal["success", "partial", "failed"]
    summary: str


class DelegateRequest(BaseModel):
    task_id: Optional[uuid.UUID] = None
    agent: AgentName
    endpoint: str        # full path, e.g. "/backend/execute"
    payload: dict[str, Any]


class DelegateResponse(BaseModel):
    task_id: Optional[uuid.UUID] = None
    agent: str
    endpoint: str
    status_code: int
    result: Any


class AgentHealth(BaseModel):
    name: str
    url: str
    status: Literal["up", "down"]
    model: Optional[str] = None
