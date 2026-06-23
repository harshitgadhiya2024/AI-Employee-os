"""Execution service endpoints."""

import uuid
from typing import AsyncGenerator

import httpx
from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse

from ..config import TASK_SERVICE_URL
from ..runner import run_in_sandbox, run_python_tests
from ..cloner import clone_repository
from ..schemas import RunRequest, RunResult, JobStatus, CloneRepoRequest, CloneRepoResult

router = APIRouter(prefix="/execute", tags=["execution"])

# In-memory job store (good enough — jobs are short-lived)
_jobs: dict[str, JobStatus] = {}


async def _log_to_task_service(task_id: uuid.UUID, org_id: uuid.UUID, result: RunResult) -> None:
    async with httpx.AsyncClient(timeout=10) as client:
        try:
            await client.post(
                f"{TASK_SERVICE_URL}/tasks/{task_id}/logs",
                json={
                    "log_type": "execution_result",
                    "content": {
                        "exit_code": result.exit_code,
                        "stdout": result.stdout[:5000],
                        "stderr": result.stderr[:2000],
                        "success": result.success,
                        "duration_ms": result.duration_ms,
                    },
                },
                headers={"X-Org-Id": str(org_id)},
            )
        except Exception:
            pass


@router.post("/run", response_model=RunResult)
async def run_code(body: RunRequest):
    """Write files to a sandbox and run a shell command inside Docker."""
    job_id = body.job_id or uuid.uuid4()
    _jobs[str(job_id)] = JobStatus(job_id=job_id, status="running")

    result = await run_in_sandbox(
        job_id=job_id,
        files=body.files,
        command=body.command,
        image=body.image,
        timeout=body.timeout,
    )

    _jobs[str(job_id)] = JobStatus(
        job_id=job_id,
        status="done" if result.success else "failed",
        exit_code=result.exit_code,
        stdout=result.stdout,
        stderr=result.stderr,
        duration_ms=result.duration_ms,
    )

    # Optionally log to task-service
    if body.task_id and body.org_id:
        await _log_to_task_service(body.task_id, body.org_id, result)

    return result


@router.post("/test", response_model=RunResult)
async def run_tests(body: RunRequest):
    """Run Python tests (pip install + pytest) in a sandboxed container."""
    job_id = body.job_id or uuid.uuid4()
    result = await run_python_tests(
        job_id=job_id,
        files=body.files,
        test_command=body.command or "pip install -q -r requirements.txt 2>/dev/null; python -m pytest -v --tb=short 2>&1",
        timeout=body.timeout,
    )

    if body.task_id and body.org_id:
        await _log_to_task_service(body.task_id, body.org_id, result)

    return result


@router.post("/clone-repo", response_model=CloneRepoResult)
async def clone_repo(body: CloneRepoRequest):
    """Clone a GitHub repository into the org/project workspace."""
    try:
        result = await clone_repository(
            org_id=str(body.org_id),
            project_id=str(body.project_id),
            repo_url=body.repo_url,
            branch=body.branch,
        )
        return CloneRepoResult(**result)
    except RuntimeError as exc:
        raise HTTPException(400, str(exc)) from exc
    except Exception as exc:
        raise HTTPException(500, f"Clone failed: {exc}") from exc


@router.get("/jobs/{job_id}", response_model=JobStatus)
async def get_job_status(job_id: uuid.UUID):
    """Get status of a running or completed job."""
    status = _jobs.get(str(job_id))
    if not status:
        raise HTTPException(404, f"Job {job_id} not found")
    return status


@router.get("/stream/{job_id}")
async def stream_logs(job_id: uuid.UUID):
    """SSE stream of job logs (polls in-memory store)."""
    async def event_gen() -> AsyncGenerator[str, None]:
        import asyncio
        for _ in range(60):  # max 60 seconds of polling
            status = _jobs.get(str(job_id))
            if status:
                yield f"data: {status.model_dump_json()}\n\n"
                if status.status in ("done", "failed", "timeout"):
                    break
            await asyncio.sleep(1)

    return StreamingResponse(event_gen(), media_type="text/event-stream")
