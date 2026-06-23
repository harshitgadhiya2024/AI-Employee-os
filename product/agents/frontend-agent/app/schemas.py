import uuid
from typing import Any, Optional
from pydantic import BaseModel


class UIFile(BaseModel):
    path: str
    content: str
    description: str = ""


class ComponentRequest(BaseModel):
    task_id: Optional[uuid.UUID] = None
    name: str
    description: str
    props: dict[str, Any] = {}
    tech_stack: dict[str, Any] = {"framework": "Next.js", "language": "TypeScript", "styling": "Tailwind CSS"}
    design_system: str = "Tailwind CSS + shadcn/ui"
    context: dict[str, Any] = {}


class PageRequest(BaseModel):
    task_id: Optional[uuid.UUID] = None
    title: str
    route: str
    description: str
    components: list[str] = []
    tech_stack: dict[str, Any] = {"framework": "Next.js 14", "language": "TypeScript"}
    context: dict[str, Any] = {}


class RefactorRequest(BaseModel):
    task_id: Optional[uuid.UUID] = None
    files: list[UIFile]
    goals: list[str] = []


class UIGenerationResponse(BaseModel):
    task_id: Optional[uuid.UUID] = None
    files: list[UIFile]
    dependencies: list[str]
    usage_example: Optional[str] = None
    api_calls: list[str] = []
    notes: str = ""


class ReviewRequest(BaseModel):
    task_id: Optional[uuid.UUID] = None
    files: list[UIFile]
