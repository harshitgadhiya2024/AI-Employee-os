"""Pydantic schemas for the devops agent."""

import uuid
from typing import Optional
from pydantic import BaseModel


class GeneratedFile(BaseModel):
    path: str
    content: str
    description: str = ""


class ExecuteRequest(BaseModel):
    task_id: uuid.UUID
    title: str
    description: str
    task_type: str = "general_devops"
    tech_stack: dict = {}
    context: dict = {}


class ExecuteResponse(BaseModel):
    task_id: uuid.UUID
    status: str
    files: list[GeneratedFile]
    summary: str = ""
    pipeline_stages: list[str] = []
    notes: str = ""
    review: dict = {}


class ReviewRequest(BaseModel):
    task_id: uuid.UUID
    title: str
    files: list[GeneratedFile]
