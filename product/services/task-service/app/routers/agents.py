"""Agent management routes."""

import uuid
from typing import Annotated, List
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, Header, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..database import get_db
from ..models import Agent, Task
from ..schemas import AgentCreate, AgentOut, AgentStatusUpdate

router = APIRouter(prefix="/agents", tags=["agents"])
DB = Annotated[AsyncSession, Depends(get_db)]

DEFAULT_AGENT_NAMES = {
    "pm": "Petra", "backend": "Ben", "frontend": "Faye",
    "qa": "Quinn", "devops": "Dev", "security": "Sam",
    "reviewer": "Rex", "supervisor": "Aria",
}


def _org_id(x_org_id: str = Header(...)) -> uuid.UUID:
    return uuid.UUID(x_org_id)


@router.post("", response_model=AgentOut, status_code=201)
async def create_agent(body: AgentCreate, db: DB, org_id: uuid.UUID = Depends(_org_id)):
    name = body.name or DEFAULT_AGENT_NAMES.get(body.role, body.role.capitalize())
    a = Agent(org_id=org_id, role=body.role, name=name, project_id=body.project_id)
    db.add(a)
    await db.flush()
    await db.refresh(a)
    return a


@router.get("", response_model=List[AgentOut])
async def list_agents(db: DB, org_id: uuid.UUID = Depends(_org_id)):
    result = await db.execute(select(Agent).where(Agent.org_id == org_id))
    return result.scalars().all()


@router.get("/{agent_id}", response_model=AgentOut)
async def get_agent(agent_id: uuid.UUID, db: DB, org_id: uuid.UUID = Depends(_org_id)):
    a = await db.get(Agent, agent_id)
    if not a or a.org_id != org_id:
        raise HTTPException(404, "Agent not found")
    return a


@router.patch("/{agent_id}/status", response_model=AgentOut)
async def update_agent_status(agent_id: uuid.UUID, body: AgentStatusUpdate, db: DB, org_id: uuid.UUID = Depends(_org_id)):
    a = await db.get(Agent, agent_id)
    if not a or a.org_id != org_id:
        raise HTTPException(404, "Agent not found")
    a.status = body.status
    if body.current_task_id is not None:
        a.current_task_id = body.current_task_id
    if body.status == "idle":
        a.current_task_id = None
        a.tasks_completed += 1
    db.add(a)
    return a


@router.post("/provision-defaults", response_model=List[AgentOut])
async def provision_default_agents(db: DB, org_id: uuid.UUID = Depends(_org_id)):
    """Create all 8 default AI employees for an organization."""
    roles = ["supervisor", "pm", "backend", "frontend", "qa", "devops", "security", "reviewer"]
    agents = []
    for role in roles:
        existing = await db.scalar(
            select(Agent).where(Agent.org_id == org_id, Agent.role == role)
        )
        if not existing:
            a = Agent(org_id=org_id, role=role, name=DEFAULT_AGENT_NAMES[role])
            db.add(a)
            await db.flush()
            await db.refresh(a)
            agents.append(a)
        else:
            agents.append(existing)
    return agents
