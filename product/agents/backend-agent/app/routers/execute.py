"""Backend agent execution endpoints."""

import uuid
from typing import Annotated

import httpx
from fastapi import APIRouter, Depends, Header, HTTPException

from ..agent import run_agent_loop, review_code
from ..config import TASK_SERVICE_URL
from ..schemas import (
    ExecuteRequest, ExecuteResponse,
    GeneratedFile, HealRequest,
    ReviewRequest,
)

router = APIRouter(prefix="/backend", tags=["backend-agent"])


def _org_id(x_org_id: str = Header(...)) -> uuid.UUID:
    return uuid.UUID(x_org_id)


def _parse_files(data: dict) -> list[GeneratedFile]:
    return [GeneratedFile(**f) for f in data.get("files", [])]


async def _update_task_status(task_id: uuid.UUID, org_id: uuid.UUID, status: str, log: dict) -> None:
    async with httpx.AsyncClient(timeout=15) as client:
        try:
            await client.patch(
                f"{TASK_SERVICE_URL}/tasks/{task_id}",
                json={"status": status},
                headers={"X-Org-Id": str(org_id)},
            )
            await client.post(
                f"{TASK_SERVICE_URL}/tasks/{task_id}/logs",
                json={"log_type": "agent_output", "content": log},
                headers={"X-Org-Id": str(org_id)},
            )
        except Exception:
            pass  # don't fail agent on task-service issues


@router.post("/execute", response_model=ExecuteResponse)
async def execute_task(
    body: ExecuteRequest,
    org_id: uuid.UUID = Depends(_org_id),
):
    """Generate backend code for a task (first pass — no execution yet)."""
    await _update_task_status(body.task_id, org_id, "in_progress", {"event": "agent_started"})

    try:
        data, iteration = await run_agent_loop(
            title=body.title,
            description=body.description,
            tech_stack=body.tech_stack,
            context=body.context,
            codebase_snippets=body.codebase_snippets,
        )
    except Exception as e:
        await _update_task_status(body.task_id, org_id, "failed", {"event": "generate_error", "error": str(e)})
        raise HTTPException(502, f"Code generation failed: {e}")

    files = _parse_files(data)

    # Self-review pass
    review_result = await review_code(body.title, files)

    await _update_task_status(body.task_id, org_id, "awaiting_approval", {
        "event": "code_generated",
        "files": [f.path for f in files],
        "summary": data.get("summary", ""),
        "review": review_result,
    })

    return ExecuteResponse(
        task_id=body.task_id,
        status="done" if review_result.get("approved", True) else "needs_review",
        iteration=iteration,
        files=files,
        summary=data.get("summary", ""),
        dependencies=data.get("dependencies", []),
        test_command=data.get("test_command", ""),
        notes=data.get("notes", ""),
        review=review_result,
    )


@router.post("/heal", response_model=ExecuteResponse)
async def heal_task(
    body: HealRequest,
    org_id: uuid.UUID = Depends(_org_id),
):
    """Feed execution errors back to Claude and get fixed code (self-healing)."""
    from ..config import MAX_HEAL_ITERATIONS
    if body.iteration > MAX_HEAL_ITERATIONS:
        await _update_task_status(body.task_id, org_id, "failed", {
            "event": "max_iterations_reached",
            "iteration": body.iteration,
        })
        raise HTTPException(422, f"Max heal iterations ({MAX_HEAL_ITERATIONS}) reached")

    await _update_task_status(body.task_id, org_id, "in_progress", {
        "event": "healing",
        "iteration": body.iteration,
    })

    try:
        data, iteration = await run_agent_loop(
            title=body.title,
            description=body.description,
            tech_stack={},
            context={},
            codebase_snippets=[],
            execution_output=body.execution_output,
            previous_files=body.previous_files,
            iteration=body.iteration,
        )
    except Exception as e:
        await _update_task_status(body.task_id, org_id, "failed", {"event": "heal_error", "error": str(e)})
        raise HTTPException(502, f"Healing failed: {e}")

    files = _parse_files(data)
    review_result = await review_code(body.title, files)

    await _update_task_status(body.task_id, org_id, "awaiting_approval", {
        "event": "code_healed",
        "iteration": iteration,
        "files": [f.path for f in files],
        "summary": data.get("summary", ""),
    })

    return ExecuteResponse(
        task_id=body.task_id,
        status="done" if review_result.get("approved", True) else "needs_review",
        iteration=iteration,
        files=files,
        summary=data.get("summary", ""),
        dependencies=data.get("dependencies", []),
        test_command=data.get("test_command", ""),
        notes=data.get("notes", ""),
        review=review_result,
    )


@router.post("/review", response_model=dict)
async def review_task_code(
    body: ReviewRequest,
    org_id: uuid.UUID = Depends(_org_id),
):
    """Run a standalone code review pass (Claude self-review)."""
    result = await review_code(body.title, body.files)
    return result


@router.get("/health")
async def health():
    from ..config import CLAUDE_MODEL
    return {"status": "ok", "service": "backend-agent", "model": CLAUDE_MODEL}
