"""DevOps agent execution endpoints."""

import uuid
from typing import Annotated

import httpx
from fastapi import APIRouter, Depends, Header, HTTPException

from ..agent import run_devops_task, review_config
from ..config import TASK_SERVICE_URL
from ..schemas import ExecuteRequest, ExecuteResponse, GeneratedFile, ReviewRequest

router = APIRouter(prefix="/devops", tags=["devops-agent"])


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
            pass


@router.post("/execute", response_model=ExecuteResponse)
async def execute_task(
    body: ExecuteRequest,
    org_id: uuid.UUID = Depends(_org_id),
):
    """Generate DevOps configuration for a task."""
    await _update_task_status(body.task_id, org_id, "in_progress", {"event": "agent_started"})

    try:
        data = await run_devops_task(
            title=body.title,
            description=body.description,
            task_type=body.task_type,
            tech_stack=body.tech_stack,
            context=body.context,
        )
    except Exception as e:
        await _update_task_status(body.task_id, org_id, "backlog", {"event": "generate_error", "error": str(e)})
        raise HTTPException(502, f"DevOps config generation failed: {e}")

    files = _parse_files(data)
    review_result = await review_config(body.title, files)

    await _update_task_status(body.task_id, org_id, "review", {
        "event": "config_generated",
        "files": [f.path for f in files],
        "summary": data.get("summary", ""),
        "review": review_result,
    })

    return ExecuteResponse(
        task_id=body.task_id,
        status="done" if review_result.get("approved", True) else "needs_review",
        files=files,
        summary=data.get("summary", ""),
        pipeline_stages=data.get("pipeline_stages", []),
        notes=data.get("notes", ""),
        review=review_result,
    )


@router.post("/review", response_model=dict)
async def review_task_config(
    body: ReviewRequest,
    org_id: uuid.UUID = Depends(_org_id),
):
    """Run a standalone review pass on DevOps config files."""
    return await review_config(body.title, body.files)


@router.get("/health")
async def health():
    from ..config import CLAUDE_MODEL
    return {"status": "ok", "service": "devops-agent", "model": CLAUDE_MODEL}
