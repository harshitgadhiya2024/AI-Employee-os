"""Pydantic schemas for memory-service."""

import uuid
from datetime import datetime
from typing import Any, Optional
from pydantic import BaseModel, Field


# ─── Project Memory ───────────────────────────────────────────────────────────

class MemoryCreate(BaseModel):
    project_id: uuid.UUID
    memory_type: str = Field(..., pattern="^(decision|context|convention|error|solution|architecture)$")
    key: str
    value: str
    metadata: dict[str, Any] = {}


class MemoryOut(BaseModel):
    id: uuid.UUID
    org_id: uuid.UUID
    project_id: uuid.UUID
    memory_type: str
    key: str
    value: str
    metadata: dict[str, Any] = Field(validation_alias="mem_metadata", default={})
    qdrant_point_id: Optional[str]
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True, "populate_by_name": True}


class MemoryUpdate(BaseModel):
    value: Optional[str] = None
    metadata: Optional[dict[str, Any]] = None


# ─── Vector Search ────────────────────────────────────────────────────────────

class SearchQuery(BaseModel):
    query: str
    project_id: Optional[uuid.UUID] = None
    collection: str = "memory"  # memory | codebase
    top_k: int = Field(5, ge=1, le=20)
    score_threshold: float = Field(0.5, ge=0.0, le=1.0)


class SearchResult(BaseModel):
    score: float
    payload: dict[str, Any]
    point_id: str


class SearchResponse(BaseModel):
    query: str
    results: list[SearchResult]


# ─── Codebase Indexing ────────────────────────────────────────────────────────

class CodeChunk(BaseModel):
    file_path: str
    content: str
    language: Optional[str] = None
    start_line: int = 0
    end_line: int = 0


class IndexRequest(BaseModel):
    project_id: uuid.UUID
    chunks: list[CodeChunk]
    file_hash: Optional[str] = None  # for incremental updates


class IndexResponse(BaseModel):
    project_id: uuid.UUID
    chunks_indexed: int
    files_updated: int


class CodebaseIndexOut(BaseModel):
    id: uuid.UUID
    project_id: uuid.UUID
    file_path: str
    file_hash: str
    language: Optional[str]
    chunk_count: int
    indexed_at: datetime

    model_config = {"from_attributes": True}
