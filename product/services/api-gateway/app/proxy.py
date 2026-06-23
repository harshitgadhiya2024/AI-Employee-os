"""Reverse-proxy helper: forward incoming request to a downstream service."""

from __future__ import annotations

import httpx
from fastapi import Request, Response
from fastapi.responses import StreamingResponse

# Shared async client — reused across requests (connection pooling)
_client: httpx.AsyncClient | None = None


def get_client() -> httpx.AsyncClient:
    global _client
    if _client is None:
        _client = httpx.AsyncClient(timeout=300.0, follow_redirects=True)
    return _client


async def forward(request: Request, target_url: str) -> Response:
    """Forward the incoming FastAPI request to target_url and stream the response back."""
    client = get_client()

    # Build downstream URL: replace gateway prefix with target base
    url = target_url.rstrip("/")

    # Rebuild headers — drop hop-by-hop headers
    excluded = {"host", "connection", "transfer-encoding", "keep-alive", "upgrade", "te", "trailers"}
    headers = {k: v for k, v in request.headers.items() if k.lower() not in excluded}

    body = await request.body()

    upstream = client.build_request(
        method=request.method,
        url=url,
        headers=headers,
        content=body,
        params=dict(request.query_params),
    )

    response = await client.send(upstream, stream=True)

    return StreamingResponse(
        response.aiter_bytes(),
        status_code=response.status_code,
        headers=dict(response.headers),
        media_type=response.headers.get("content-type"),
    )
