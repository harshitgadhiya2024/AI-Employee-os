"""Task Messages — chat thread between agents and humans on a task."""

import uuid
from typing import Annotated, List, Optional

from fastapi import APIRouter, Depends, Header, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..database import get_db
from ..models import Task, TaskMessage
from ..schemas import TaskMessageCreate, TaskMessageOut

router = APIRouter(prefix="/tasks", tags=["messages"])
DB = Annotated[AsyncSession, Depends(get_db)]


def _org_id(x_org_id: str = Header(...)) -> uuid.UUID:
    return uuid.UUID(x_org_id)


@router.get("/{task_id}/messages", response_model=List[TaskMessageOut])
async def list_messages(task_id: uuid.UUID, db: DB, org_id: uuid.UUID = Depends(_org_id)):
    t = await db.get(Task, task_id)
    if not t or t.org_id != org_id:
        raise HTTPException(404, "Task not found")
    result = await db.execute(
        select(TaskMessage)
        .where(TaskMessage.task_id == task_id)
        .order_by(TaskMessage.created_at)
    )
    return result.scalars().all()


@router.post("/{task_id}/messages", response_model=TaskMessageOut, status_code=201)
async def post_message(task_id: uuid.UUID, body: TaskMessageCreate, db: DB,
                       org_id: uuid.UUID = Depends(_org_id)):
    t = await db.get(Task, task_id)
    if not t or t.org_id != org_id:
        raise HTTPException(404, "Task not found")
    msg = TaskMessage(task_id=task_id, org_id=org_id, **body.model_dump())
    db.add(msg)
    await db.flush()
    await db.refresh(msg)
    return msg


# ── Internal endpoint — used by agent services (no auth, org_id from body) ────

@router.post("/{task_id}/messages/internal", response_model=TaskMessageOut, status_code=201)
async def post_agent_message(
    task_id: uuid.UUID,
    body: TaskMessageCreate,
    db: DB,
    x_org_id: Optional[str] = Header(None),
):
    """Called by agent services. Org-id via header OR derived from task."""
    t = await db.get(Task, task_id)
    if not t:
        raise HTTPException(404, "Task not found")
    org = uuid.UUID(x_org_id) if x_org_id else t.org_id
    msg = TaskMessage(task_id=task_id, org_id=org, **body.model_dump())
    db.add(msg)
    await db.flush()
    await db.refresh(msg)
    return msg


@router.get("/{task_id}/messages/latest-human", response_model=Optional[TaskMessageOut])
async def latest_human_message(task_id: uuid.UUID, db: DB):
    """Internal: fetch the most recent human message for a task (used by agent poller)."""
    result = await db.execute(
        select(TaskMessage)
        .where(TaskMessage.task_id == task_id, TaskMessage.sender_type == "human")
        .order_by(TaskMessage.created_at.desc())
        .limit(1)
    )
    return result.scalar_one_or_none()
