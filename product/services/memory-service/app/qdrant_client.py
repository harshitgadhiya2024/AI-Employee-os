"""Qdrant vector store client with collection management."""

import os
import uuid
from typing import Any
from qdrant_client import AsyncQdrantClient
from qdrant_client.models import (
    Distance, VectorParams, PointStruct,
    Filter, FieldCondition, MatchValue,
    SearchRequest, ScoredPoint,
)

QDRANT_URL = os.getenv("QDRANT_URL", "http://qdrant:6333")

# Collection names
COLL_MEMORY = "project_memory"
COLL_CODEBASE = "codebase_chunks"

VECTOR_DIM = 1536  # text-embedding-3-small dimension


_client: AsyncQdrantClient | None = None


def get_qdrant() -> AsyncQdrantClient:
    global _client
    if _client is None:
        _client = AsyncQdrantClient(url=QDRANT_URL)
    return _client


async def ensure_collections():
    """Create Qdrant collections if they don't exist."""
    client = get_qdrant()
    existing = {c.name for c in (await client.get_collections()).collections}

    for coll_name in (COLL_MEMORY, COLL_CODEBASE):
        if coll_name not in existing:
            await client.create_collection(
                collection_name=coll_name,
                vectors_config=VectorParams(size=VECTOR_DIM, distance=Distance.COSINE),
            )


async def upsert_point(
    collection: str,
    point_id: str,
    vector: list[float],
    payload: dict[str, Any],
):
    client = get_qdrant()
    await client.upsert(
        collection_name=collection,
        points=[PointStruct(id=point_id, vector=vector, payload=payload)],
    )


async def search_similar(
    collection: str,
    vector: list[float],
    org_id: str,
    project_id: str | None,
    top_k: int = 5,
    score_threshold: float = 0.5,
) -> list[ScoredPoint]:
    client = get_qdrant()
    conditions = [FieldCondition(key="org_id", match=MatchValue(value=org_id))]
    if project_id:
        conditions.append(FieldCondition(key="project_id", match=MatchValue(value=project_id)))

    return await client.search(
        collection_name=collection,
        query_vector=vector,
        query_filter=Filter(must=conditions),
        limit=top_k,
        score_threshold=score_threshold,
        with_payload=True,
    )


async def delete_points_by_project(collection: str, project_id: str):
    client = get_qdrant()
    await client.delete(
        collection_name=collection,
        points_selector=Filter(
            must=[FieldCondition(key="project_id", match=MatchValue(value=project_id))]
        ),
    )
