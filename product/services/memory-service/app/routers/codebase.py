"""Codebase indexing and semantic code search."""

import hashlib
import uuid
from typing import Annotated, List, Optional

from fastapi import APIRouter, Depends, Header, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..database import get_db
from ..embeddings import embed_batch
from ..models import CodebaseIndex
from ..qdrant_client import COLL_CODEBASE, delete_points_by_project, search_similar, upsert_point
from ..schemas import (
    CodebaseIndexOut, IndexRequest, IndexResponse,
    SearchQuery, SearchResponse, SearchResult,
)
from ..embeddings import embed

router = APIRouter(prefix="/codebase", tags=["codebase"])
DB = Annotated[AsyncSession, Depends(get_db)]

CHUNK_SIZE = 60  # lines per chunk for splitting large files


def _org_id(x_org_id: str = Header(...)) -> uuid.UUID:
    return uuid.UUID(x_org_id)


def _chunk_text(content: str, chunk_size: int = CHUNK_SIZE) -> list[str]:
    """Split content into overlapping line-based chunks."""
    lines = content.splitlines()
    if not lines:
        return [content]
    chunks = []
    step = max(1, chunk_size - 10)  # 10-line overlap
    for i in range(0, len(lines), step):
        chunk = "\n".join(lines[i : i + chunk_size])
        if chunk.strip():
            chunks.append(chunk)
    return chunks or [content]


@router.post("/index", response_model=IndexResponse)
async def index_codebase(body: IndexRequest, db: DB, org_id: uuid.UUID = Depends(_org_id)):
    """Embed and store codebase chunks in Qdrant; track file state in Postgres."""
    project_id_str = str(body.project_id)
    all_texts: list[str] = []
    chunk_meta: list[dict] = []

    # Group chunks by file to detect duplicates
    files_seen: dict[str, list] = {}
    for chunk in body.chunks:
        files_seen.setdefault(chunk.file_path, []).append(chunk)

    files_updated = 0
    total_chunks = 0

    for file_path, file_chunks in files_seen.items():
        file_content = "\n".join(c.content for c in file_chunks)
        file_hash = hashlib.sha256(file_content.encode()).hexdigest()[:16]

        # Skip if already indexed at same hash
        existing = await db.scalar(
            select(CodebaseIndex).where(
                CodebaseIndex.project_id == body.project_id,
                CodebaseIndex.file_path == file_path,
            )
        )
        if existing and existing.file_hash == file_hash:
            continue

        language = file_chunks[0].language
        for chunk in file_chunks:
            sub_chunks = _chunk_text(chunk.content)
            for i, text in enumerate(sub_chunks):
                full_text = f"File: {file_path}\nLanguage: {language or 'unknown'}\n\n{text}"
                all_texts.append(full_text)
                chunk_meta.append({
                    "file_path": file_path,
                    "file_hash": file_hash,
                    "language": language,
                    "chunk_index": i,
                    "project_id": project_id_str,
                })

        # Upsert index record
        if existing:
            existing.file_hash = file_hash
            existing.chunk_count = len(all_texts)
            db.add(existing)
        else:
            idx = CodebaseIndex(
                org_id=org_id,
                project_id=body.project_id,
                file_path=file_path,
                file_hash=file_hash,
                language=language,
                chunk_count=0,
            )
            db.add(idx)
        files_updated += 1

    if all_texts:
        vectors = await embed_batch(all_texts)
        for i, (vector, meta) in enumerate(zip(vectors, chunk_meta)):
            point_id = str(uuid.uuid4())
            await upsert_point(
                COLL_CODEBASE,
                point_id,
                vector,
                {
                    "org_id": str(org_id),
                    "project_id": meta["project_id"],
                    "file_path": meta["file_path"],
                    "language": meta.get("language"),
                    "chunk_index": meta["chunk_index"],
                    "text": all_texts[i][:500],  # store preview
                },
            )
        total_chunks = len(all_texts)

    return IndexResponse(
        project_id=body.project_id,
        chunks_indexed=total_chunks,
        files_updated=files_updated,
    )


@router.post("/search", response_model=SearchResponse)
async def search_code(body: SearchQuery, org_id: uuid.UUID = Depends(_org_id)):
    """Semantic search across indexed codebase."""
    vector = await embed(body.query)
    hits = await search_similar(
        COLL_CODEBASE,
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


@router.get("/index/{project_id}", response_model=List[CodebaseIndexOut])
async def list_indexed_files(
    project_id: uuid.UUID, db: DB, org_id: uuid.UUID = Depends(_org_id)
):
    result = await db.execute(
        select(CodebaseIndex).where(
            CodebaseIndex.org_id == org_id,
            CodebaseIndex.project_id == project_id,
        )
    )
    return result.scalars().all()


@router.delete("/index/{project_id}", status_code=204)
async def clear_project_index(
    project_id: uuid.UUID, db: DB, org_id: uuid.UUID = Depends(_org_id)
):
    """Delete all indexed chunks for a project from Qdrant and DB."""
    await delete_points_by_project(COLL_CODEBASE, str(project_id))
    result = await db.execute(
        select(CodebaseIndex).where(
            CodebaseIndex.org_id == org_id,
            CodebaseIndex.project_id == project_id,
        )
    )
    for row in result.scalars().all():
        await db.delete(row)


