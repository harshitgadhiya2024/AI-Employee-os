"""Task CRUD + Kanban workflow + logs + approvals."""

import uuid
from datetime import datetime, timezone
from typing import Annotated, List, Optional

from fastapi import APIRouter, Depends, Header, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..database import get_db
from ..models import Agent, Approval, Task, TaskLog
from ..schemas import (
    ApprovalCreate, ApprovalOut, ApprovalRespond,
    KanbanBoard, TaskCreate, TaskLogCreate, TaskLogOut, TaskOut, TaskUpdate,
)

router = APIRouter(prefix="/tasks", tags=["tasks"])
DB = Annotated[AsyncSession, Depends(get_db)]

VALID_STATUSES = {"backlog", "todo", "planning", "in_progress", "waiting_input", "review", "done"}
VALID_TRANSITIONS = {
    "backlog":       {"todo", "planning", "in_progress"},
    "todo":          {"planning", "in_progress", "backlog"},
    "planning":      {"in_progress", "todo", "backlog"},
    "in_progress":   {"review", "done", "backlog", "waiting_input"},
    "waiting_input": {"in_progress", "review", "backlog"},
    "review":        {"in_progress", "done", "todo"},
    "done":          set(),
}


def _org_id(x_org_id: str = Header(...)) -> uuid.UUID:
    return uuid.UUID(x_org_id)

def _user_id(x_user_id: str = Header(None)) -> Optional[uuid.UUID]:
    return uuid.UUID(x_user_id) if x_user_id else None


@router.post("", response_model=TaskOut, status_code=201)
async def create_task(body: TaskCreate, db: DB,
                      org_id: uuid.UUID = Depends(_org_id),
                      user_id: Optional[uuid.UUID] = Depends(_user_id)):
    data = body.model_dump()
    # Remove status from data so we control it below
    requested_status = data.pop("status", None)
    task = Task(org_id=org_id, created_by=user_id, **data)
    db.add(task)
    await db.flush()
    # Move to "todo" when an agent is set
    if task.assigned_agent_id or task.assigned_agent:
        task.status = "todo"
    elif requested_status and requested_status in VALID_STATUSES:
        task.status = requested_status
    await db.flush()
    await db.refresh(task)
    return task


@router.get("", response_model=List[TaskOut])
async def list_tasks(db: DB,
                     org_id: uuid.UUID = Depends(_org_id),
                     project_id: Optional[uuid.UUID] = Query(None),
                     status: Optional[str] = Query(None),
                     assigned_agent_id: Optional[uuid.UUID] = Query(None),
                     assigned_agent: Optional[str] = Query(None)):
    q = select(Task).where(Task.org_id == org_id)
    if project_id:
        q = q.where(Task.project_id == project_id)
    if status:
        q = q.where(Task.status == status)
    if assigned_agent_id:
        q = q.where(Task.assigned_agent_id == assigned_agent_id)
    if assigned_agent:
        q = q.where(Task.assigned_agent == assigned_agent)
    result = await db.execute(q.order_by(Task.created_at.desc()))
    return result.scalars().all()


# ─── Internal polling endpoint (no org header — used by agent services) ──────

@router.get("/internal/assigned", response_model=List[TaskOut])
async def get_assigned_tasks_for_role(
    db: DB,
    role: str = Query(..., description="Agent role, e.g. 'pm'"),
    status: str = Query("todo"),
):
    """Internal endpoint for agent services to poll their assigned tasks across all orgs."""
    q = select(Task).where(Task.assigned_agent == role, Task.status == status)
    result = await db.execute(q.order_by(Task.created_at))
    return result.scalars().all()


@router.get("/kanban/{project_id}", response_model=KanbanBoard)
async def get_kanban_board(project_id: uuid.UUID, db: DB, org_id: uuid.UUID = Depends(_org_id)):
    result = await db.execute(
        select(Task).where(Task.org_id == org_id, Task.project_id == project_id)
    )
    tasks = result.scalars().all()
    board = KanbanBoard()
    status_map = {
        "backlog":     board.backlog,
        "todo":        board.todo,
        "planning":    board.planning,
        "in_progress": board.in_progress,
        "review":      board.review,
        "done":        board.done,
    }
    for t in tasks:
        col = status_map.get(t.status)
        if col is not None:
            col.append(TaskOut.model_validate(t))
    return board


@router.get("/{task_id}", response_model=TaskOut)
async def get_task(task_id: uuid.UUID, db: DB, org_id: uuid.UUID = Depends(_org_id)):
    t = await db.get(Task, task_id)
    if not t or t.org_id != org_id:
        raise HTTPException(404, "Task not found")
    return t


@router.patch("/{task_id}", response_model=TaskOut)
async def update_task(task_id: uuid.UUID, body: TaskUpdate, db: DB, org_id: uuid.UUID = Depends(_org_id)):
    t = await db.get(Task, task_id)
    if not t or t.org_id != org_id:
        raise HTTPException(404, "Task not found")

    if body.status and body.status != t.status:
        allowed = VALID_TRANSITIONS.get(t.status, set())
        if body.status not in allowed:
            raise HTTPException(400, f"Cannot transition from '{t.status}' to '{body.status}'")
        if body.status == "in_progress" and not t.started_at:
            t.started_at = datetime.now(timezone.utc)
        if body.status == "done":
            t.completed_at = datetime.now(timezone.utc)

    for k, v in body.model_dump(exclude_none=True).items():
        setattr(t, k, v)
    db.add(t)
    return t


@router.delete("/{task_id}", status_code=204)
async def delete_task(task_id: uuid.UUID, db: DB, org_id: uuid.UUID = Depends(_org_id)):
    t = await db.get(Task, task_id)
    if not t or t.org_id != org_id:
        raise HTTPException(404, "Task not found")
    await db.delete(t)


# ─── Task Logs ────────────────────────────────────────────────────────────────

@router.post("/{task_id}/logs", response_model=TaskLogOut, status_code=201)
async def add_log(task_id: uuid.UUID, body: TaskLogCreate, db: DB, org_id: uuid.UUID = Depends(_org_id)):
    t = await db.get(Task, task_id)
    if not t or t.org_id != org_id:
        raise HTTPException(404, "Task not found")
    log = TaskLog(task_id=task_id, **body.model_dump())
    db.add(log)
    await db.flush()
    await db.refresh(log)
    return log


@router.get("/{task_id}/logs", response_model=List[TaskLogOut])
async def get_logs(task_id: uuid.UUID, db: DB, org_id: uuid.UUID = Depends(_org_id)):
    t = await db.get(Task, task_id)
    if not t or t.org_id != org_id:
        raise HTTPException(404, "Task not found")
    result = await db.execute(
        select(TaskLog).where(TaskLog.task_id == task_id).order_by(TaskLog.created_at)
    )
    return result.scalars().all()


# ─── Approvals ────────────────────────────────────────────────────────────────

@router.post("/{task_id}/approvals", response_model=ApprovalOut, status_code=201)
async def request_approval(task_id: uuid.UUID, body: ApprovalCreate, db: DB, org_id: uuid.UUID = Depends(_org_id)):
    t = await db.get(Task, task_id)
    if not t or t.org_id != org_id:
        raise HTTPException(404, "Task not found")

    from datetime import timedelta
    expires = datetime.now(timezone.utc) + timedelta(hours=4)
    approval = Approval(task_id=task_id, expires_at=expires, **body.model_dump())
    db.add(approval)
    # Move task to review status
    t.status = "review"
    db.add(t)
    await db.flush()
    await db.refresh(approval)
    return approval


@router.get("/{task_id}/approvals", response_model=List[ApprovalOut])
async def list_approvals(task_id: uuid.UUID, db: DB, org_id: uuid.UUID = Depends(_org_id)):
    result = await db.execute(
        select(Approval).where(Approval.task_id == task_id).order_by(Approval.requested_at.desc())
    )
    return result.scalars().all()


@router.post("/{task_id}/approvals/{approval_id}/respond", response_model=ApprovalOut)
async def respond_to_approval(
    task_id: uuid.UUID,
    approval_id: uuid.UUID,
    body: ApprovalRespond,
    db: DB,
    org_id: uuid.UUID = Depends(_org_id),
    user_id: Optional[uuid.UUID] = Depends(_user_id),
):
    approval = await db.get(Approval, approval_id)
    if not approval or approval.task_id != task_id:
        raise HTTPException(404, "Approval not found")
    if approval.status != "pending":
        raise HTTPException(400, f"Approval already {approval.status}")

    approval.status = body.status
    approval.response = body.response
    approval.responded_by = user_id
    approval.responded_at = datetime.now(timezone.utc)
    db.add(approval)

    # Move task back to in_progress after approval response
    t = await db.get(Task, task_id)
    if t and t.status == "review":
        t.status = "in_progress"
        db.add(t)

    return approval
