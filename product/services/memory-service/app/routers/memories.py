"""Project memory CRUD + vector-backed search."""

import uuid
from typing import Annotated, List, Optional

from fastapi import APIRouter, Depends, Header, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..database import get_db
from ..embeddings import embed
from ..models import ProjectMemory
from ..qdrant_client import COLL_MEMORY, search_similar, upsert_point
from ..schemas import MemoryCreate, MemoryOut, MemoryUpdate, SearchQuery, SearchResponse, SearchResult

router = APIRouter(prefix="/memories", tags=["memories"])
DB = Annotated[AsyncSession, Depends(get_db)]


def _org_id(x_org_id: str = Header(...)) -> uuid.UUID:
    return uuid.UUID(x_org_id)


@router.post("", response_model=MemoryOut, status_code=201)
async def create_memory(body: MemoryCreate, db: DB, org_id: uuid.UUID = Depends(_org_id)):
    mem = ProjectMemory(
        org_id=org_id,
        project_id=body.project_id,
        memory_type=body.memory_type,
        key=body.key,
        value=body.value,
        mem_metadata=body.metadata,
    )
    db.add(mem)
    await db.flush()
    await db.refresh(mem)

    # Embed and store in Qdrant
    try:
        text = f"{body.memory_type}: {body.key}\n{body.value}"
        vector = await embed(text)
        point_id = str(mem.id)
        await upsert_point(
            COLL_MEMORY,
            point_id,
            vector,
            {
                "org_id": str(org_id),
                "project_id": str(body.project_id),
                "memory_type": body.memory_type,
                "key": body.key,
                "value": body.value,
                "memory_id": str(mem.id),
            },
        )
        mem.qdrant_point_id = point_id
        db.add(mem)
    except Exception:
        # Store in DB even if embedding fails
        pass

    return mem


@router.get("", response_model=List[MemoryOut])
async def list_memories(
    db: DB,
    org_id: uuid.UUID = Depends(_org_id),
    project_id: Optional[uuid.UUID] = Query(None),
    memory_type: Optional[str] = Query(None),
):
    q = select(ProjectMemory).where(ProjectMemory.org_id == org_id)
    if project_id:
        q = q.where(ProjectMemory.project_id == project_id)
    if memory_type:
        q = q.where(ProjectMemory.memory_type == memory_type)
    result = await db.execute(q.order_by(ProjectMemory.created_at.desc()))
    return result.scalars().all()


@router.get("/{memory_id}", response_model=MemoryOut)
async def get_memory(memory_id: uuid.UUID, db: DB, org_id: uuid.UUID = Depends(_org_id)):
    m = await db.get(ProjectMemory, memory_id)
    if not m or m.org_id != org_id:
        raise HTTPException(404, "Memory not found")
    return m


@router.patch("/{memory_id}", response_model=MemoryOut)
async def update_memory(
    memory_id: uuid.UUID, body: MemoryUpdate, db: DB, org_id: uuid.UUID = Depends(_org_id)
):
    m = await db.get(ProjectMemory, memory_id)
    if not m or m.org_id != org_id:
        raise HTTPException(404, "Memory not found")
    if body.value is not None:
        m.value = body.value
    if body.metadata is not None:
        m.mem_metadata = body.metadata
    db.add(m)

    # Re-embed on update
    if body.value is not None:
        try:
            text = f"{m.memory_type}: {m.key}\n{m.value}"
            vector = await embed(text)
            await upsert_point(
                COLL_MEMORY,
                str(memory_id),
                vector,
                {
                    "org_id": str(org_id),
                    "project_id": str(m.project_id),
                    "memory_type": m.memory_type,
                    "key": m.key,
                    "value": m.value,
                    "memory_id": str(memory_id),
                },
            )
        except Exception:
            pass

    return m


@router.delete("/{memory_id}", status_code=204)
async def delete_memory(memory_id: uuid.UUID, db: DB, org_id: uuid.UUID = Depends(_org_id)):
    m = await db.get(ProjectMemory, memory_id)
    if not m or m.org_id != org_id:
        raise HTTPException(404, "Memory not found")
    await db.delete(m)


@router.post("/search", response_model=SearchResponse)
async def search_memories(body: SearchQuery, org_id: uuid.UUID = Depends(_org_id)):
    vector = await embed(body.query)
    hits = await search_similar(
        COLL_MEMORY,
        vector,
        str(org_id),
        str(body.project_id) if body.project_id else None,
        top_k=body.top_k,
        score_threshold=body.score_threshold,
    )
    return SearchResponse(
        query=body.query,
        results=[
            SearchResult(score=h.score, payload=h.payload, point_id=str(h.id))
            for h in hits
        ],
    )
