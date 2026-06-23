"""Project CRUD routes."""

import uuid
from typing import Annotated, List

import httpx
from fastapi import APIRouter, Depends, Header, HTTPException
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ..config import EXECUTION_SERVICE_URL, GITHUB_SERVICE_URL, RUNNING_TASK_STATUSES
from ..database import get_db
from ..models import Project, Task
from ..schemas import ProjectCreate, ProjectOut, ProjectUpdate

router = APIRouter(prefix="/projects", tags=["projects"])
DB = Annotated[AsyncSession, Depends(get_db)]


def _org_id(x_org_id: str = Header(...)) -> uuid.UUID:
    return uuid.UUID(x_org_id)


def _project_to_out(
    project: Project,
    task_count: int = 0,
    running_task_count: int = 0,
    setup_message: str | None = None,
) -> ProjectOut:
    return ProjectOut(
        id=project.id,
        org_id=project.org_id,
        name=project.name,
        description=project.description,
        github_repo_url=project.github_repo_url,
        github_repo_full_name=project.github_repo_full_name,
        default_branch=project.default_branch,
        setup_status=project.setup_status or "pending",
        workspace_path=project.workspace_path,
        setup_message=setup_message,
        tech_stack=project.tech_stack or {},
        is_active=project.is_active,
        task_count=task_count,
        running_task_count=running_task_count,
        created_at=project.created_at,
    )


def _upstream_detail(resp: httpx.Response) -> str:
    try:
        data = resp.json()
        if isinstance(data, dict):
            detail = data.get("detail")
            if detail:
                return str(detail)
    except Exception:
        pass
    text = (resp.text or "").strip()
    return text[:500] if text else "Repo setup failed"


async def _setup_github_repo(
    org_id: uuid.UUID,
    project: Project,
) -> dict:
    """Clone linked GitHub repo into execution workspace."""
    if not project.github_repo_full_name:
        project.setup_status = "ready"
        return {"success": True, "message": "No repository linked"}

    project.setup_status = "cloning"
    async with httpx.AsyncClient(timeout=300) as client:
        resp = await client.post(
            f"{GITHUB_SERVICE_URL}/repos/setup-project",
            json={
                "project_id": str(project.id),
                "full_name": project.github_repo_full_name,
                "default_branch": project.default_branch,
                "repo_url": project.github_repo_url,
                "project_name": project.name,
                "project_description": project.description,
            },
            headers={"X-Org-Id": str(org_id)},
        )
        if resp.status_code >= 400:
            project.setup_status = "failed"
            detail = _upstream_detail(resp)
            status = 502 if resp.status_code >= 500 else resp.status_code
            raise HTTPException(status, detail)

        data = resp.json()
        project.setup_status = "ready" if data.get("success") else "failed"
        project.workspace_path = data.get("workspace_path")
        return data


@router.post("", response_model=ProjectOut, status_code=201)
async def create_project(body: ProjectCreate, db: DB, org_id: uuid.UUID = Depends(_org_id)):
    if not body.github_repo_full_name:
        raise HTTPException(400, "Select a GitHub repository to connect")

    p = Project(
        org_id=org_id,
        name=body.name,
        description=body.description,
        github_repo_url=body.github_repo_url or f"https://github.com/{body.github_repo_full_name}",
        github_repo_full_name=body.github_repo_full_name,
        default_branch=body.default_branch,
        setup_status="pending",
    )
    db.add(p)
    await db.flush()
    await db.refresh(p)

    try:
        setup_data = await _setup_github_repo(org_id, p)
    except HTTPException:
        db.add(p)
        await db.flush()
        raise

    db.add(p)
    await db.flush()
    await db.refresh(p)
    return _project_to_out(p, setup_message=setup_data.get("message"))


@router.get("", response_model=List[ProjectOut])
async def list_projects(db: DB, org_id: uuid.UUID = Depends(_org_id)):
    projects = (
        await db.execute(
            select(Project).where(Project.org_id == org_id, Project.is_active == True)
            .order_by(Project.created_at.desc())
        )
    ).scalars().all()

    if not projects:
        return []

    project_ids = [p.id for p in projects]
    counts = await db.execute(
        select(
            Task.project_id,
            func.count(Task.id).label("task_count"),
            func.count(Task.id).filter(Task.status.in_(RUNNING_TASK_STATUSES)).label("running_task_count"),
        )
        .where(Task.project_id.in_(project_ids), Task.org_id == org_id)
        .group_by(Task.project_id)
    )
    count_map = {
        row.project_id: (row.task_count, row.running_task_count)
        for row in counts.all()
    }

    return [
        _project_to_out(
            p,
            task_count=count_map.get(p.id, (0, 0))[0],
            running_task_count=count_map.get(p.id, (0, 0))[1],
        )
        for p in projects
    ]


@router.get("/{project_id}", response_model=ProjectOut)
async def get_project(project_id: uuid.UUID, db: DB, org_id: uuid.UUID = Depends(_org_id)):
    p = await db.get(Project, project_id)
    if not p or p.org_id != org_id:
        raise HTTPException(404, "Project not found")

    counts = await db.execute(
        select(
            func.count(Task.id),
            func.count(Task.id).filter(Task.status.in_(RUNNING_TASK_STATUSES)),
        ).where(Task.project_id == project_id, Task.org_id == org_id)
    )
    task_count, running_task_count = counts.one()
    return _project_to_out(p, task_count=task_count, running_task_count=running_task_count)


@router.patch("/{project_id}", response_model=ProjectOut)
async def update_project(project_id: uuid.UUID, body: ProjectUpdate, db: DB, org_id: uuid.UUID = Depends(_org_id)):
    p = await db.get(Project, project_id)
    if not p or p.org_id != org_id:
        raise HTTPException(404, "Project not found")
    for k, v in body.model_dump(exclude_none=True).items():
        setattr(p, k, v)
    db.add(p)
    return _project_to_out(p)


@router.delete("/{project_id}", status_code=204)
async def delete_project(project_id: uuid.UUID, db: DB, org_id: uuid.UUID = Depends(_org_id)):
    p = await db.get(Project, project_id)
    if not p or p.org_id != org_id:
        raise HTTPException(404, "Project not found")
    p.is_active = False
    db.add(p)
