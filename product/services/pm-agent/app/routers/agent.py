"""PM Agent endpoints — breakdown, clarification, PRD generation, task execution."""

import json
import uuid
from typing import Annotated

import httpx
from fastapi import APIRouter, Depends, Header, HTTPException

from ..config import TASK_SERVICE_URL
from ..llm import pm_chat
from ..prompts import PM_SYSTEM, BREAKDOWN_PROMPT, CLARIFICATION_PROMPT, PRD_PROMPT
from ..schemas import (
    BreakdownRequest, BreakdownResponse, SubTask,
    ClarificationRequest, ClarificationResponse,
    PRDRequest, PRDResponse,
    ExecuteTaskRequest, ExecuteTaskResponse,
)
from ..task_executor import execute_pm_task

router = APIRouter(prefix="/pm", tags=["pm-agent"])


def _org_id(x_org_id: str = Header(...)) -> uuid.UUID:
    return uuid.UUID(x_org_id)


def _parse_json(raw: str) -> dict:
    import re
    text = re.sub(r"^\s+", "", raw, flags=re.UNICODE)
    text = re.sub(r"\s+$", "", text, flags=re.UNICODE)
    if text.startswith("```"):
        lines = text.split("\n")
        text = "\n".join(lines[1:-1] if lines[-1].strip() == "```" else lines[1:])
    return json.loads(text.strip())


# ── Execute Task (main PM agent endpoint) ────────────────────────────────────

@router.post("/execute-task", response_model=ExecuteTaskResponse)
async def execute_task(
    body: ExecuteTaskRequest,
    org_id: uuid.UUID = Depends(_org_id),
):
    """Execute any PM-level task: PRD generation, task breakdown, sprint planning,
    project planning, requirement gathering, budget estimation. Automatically creates
    a git branch, writes the document, and opens a GitHub PR."""
    result = await execute_pm_task(
        org_id=str(org_id),
        project_id=body.project_id,
        task_id=body.task_id,
        title=body.title,
        description=body.description,
        github_repo=body.github_repo,
        branch_name=body.branch_name,
        context=body.context,
    )
    return ExecuteTaskResponse(**result)


# ── Existing endpoints (unchanged) ───────────────────────────────────────────

@router.post("/breakdown", response_model=BreakdownResponse)
async def breakdown_task(
    body: BreakdownRequest,
    org_id: uuid.UUID = Depends(_org_id),
):
    """Break a feature request into subtasks assigned to agent roles."""
    prompt = BREAKDOWN_PROMPT.format(
        title=body.title,
        description=body.description,
        tech_stack=json.dumps(body.tech_stack),
        context=json.dumps(body.context),
    )
    raw = await pm_chat([
        {"role": "system", "content": PM_SYSTEM},
        {"role": "user", "content": prompt},
    ])

    try:
        data = _parse_json(raw)
    except (json.JSONDecodeError, ValueError) as e:
        raise HTTPException(502, f"LLM returned invalid JSON: {e}\nRaw: {raw[:300]}")
    except httpx.HTTPError as e:
        raise HTTPException(502, f"LLM network error: {e}")

    subtasks = [SubTask(**st) for st in data.get("subtasks", [])]
    return BreakdownResponse(
        project_id=body.project_id,
        original_title=body.title,
        subtasks=subtasks,
        clarification_needed=data.get("clarification_needed", False),
        clarification_questions=data.get("clarification_questions", []),
        estimated_total_hours=data.get("estimated_total_hours", 0.0),
    )


@router.post("/clarify", response_model=ClarificationResponse)
async def clarify_task(
    body: ClarificationRequest,
    org_id: uuid.UUID = Depends(_org_id),
):
    """Ask clarification questions or confirm task is ready for implementation."""
    prompt = CLARIFICATION_PROMPT.format(
        task_description=body.task_description,
        answers=json.dumps(body.answers),
        context=json.dumps(body.context),
    )
    raw = await pm_chat([
        {"role": "system", "content": PM_SYSTEM},
        {"role": "user", "content": prompt},
    ])

    try:
        data = _parse_json(raw)
    except (json.JSONDecodeError, ValueError) as e:
        raise HTTPException(502, f"LLM returned invalid JSON: {e}")

    return ClarificationResponse(
        questions=data.get("questions", []),
        ready_to_proceed=data.get("ready_to_proceed", False),
        refined_description=data.get("refined_description"),
    )


@router.post("/prd", response_model=PRDResponse)
async def generate_prd(
    body: PRDRequest,
    org_id: uuid.UUID = Depends(_org_id),
):
    """Generate a Product Requirements Document for a feature."""
    prompt = PRD_PROMPT.format(
        feature_title=body.feature_title,
        raw_requirements=body.raw_requirements,
        tech_stack=json.dumps(body.tech_stack),
    )
    raw = await pm_chat([
        {"role": "system", "content": PM_SYSTEM},
        {"role": "user", "content": prompt},
    ])

    try:
        data = _parse_json(raw)
    except (json.JSONDecodeError, ValueError) as e:
        raise HTTPException(502, f"LLM returned invalid JSON: {e}")

    return PRDResponse(
        project_id=body.project_id,
        feature_title=body.feature_title,
        prd=data.get("prd", ""),
        acceptance_criteria=data.get("acceptance_criteria", []),
        out_of_scope=data.get("out_of_scope", []),
    )


@router.post("/breakdown-and-create-tasks")
async def breakdown_and_create(
    body: BreakdownRequest,
    org_id: uuid.UUID = Depends(_org_id),
):
    """Break down a feature AND immediately create tasks in task-service."""
    prompt = BREAKDOWN_PROMPT.format(
        title=body.title,
        description=body.description,
        tech_stack=json.dumps(body.tech_stack),
        context=json.dumps(body.context),
    )
    raw = await pm_chat([
        {"role": "system", "content": PM_SYSTEM},
        {"role": "user", "content": prompt},
    ])

    try:
        data = _parse_json(raw)
    except (json.JSONDecodeError, ValueError) as e:
        raise HTTPException(502, f"LLM returned invalid JSON: {e}")

    subtasks = data.get("subtasks", [])
    if not subtasks:
        raise HTTPException(422, "LLM returned no subtasks")

    async with httpx.AsyncClient(timeout=30) as client:
        project_id = str(body.project_id)
        proj_check = await client.get(
            f"{TASK_SERVICE_URL}/projects/{project_id}",
            headers={"X-Org-Id": str(org_id)},
        )
        if proj_check.status_code == 404:
            proj_resp = await client.post(
                f"{TASK_SERVICE_URL}/projects",
                json={"name": body.title},
                headers={"X-Org-Id": str(org_id)},
            )
            if proj_resp.status_code == 201:
                project_id = proj_resp.json()["id"]

        created = []
        for st in subtasks:
            try:
                resp = await client.post(
                    f"{TASK_SERVICE_URL}/tasks",
                    json={
                        "project_id": project_id,
                        "title": st["title"],
                        "description": st["description"],
                        "priority": st.get("priority", "medium"),
                        "complexity": st.get("complexity", "m"),
                    },
                    headers={"X-Org-Id": str(org_id)},
                )
                if resp.status_code == 201:
                    created.append(resp.json())
            except Exception:
                pass

    return {
        "project_id": project_id,
        "subtasks_generated": len(subtasks),
        "tasks_created": len(created),
        "clarification_needed": data.get("clarification_needed", False),
        "clarification_questions": data.get("clarification_questions", []),
        "estimated_total_hours": data.get("estimated_total_hours", 0.0),
        "created_task_ids": [t["id"] for t in created],
    }
