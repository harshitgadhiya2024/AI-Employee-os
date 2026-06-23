"""API Gateway — single entry point for all AI Employee OS clients."""

from __future__ import annotations

import time
from contextlib import asynccontextmanager

import httpx
from fastapi import Depends, FastAPI, Request, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .auth_middleware import PUBLIC_PATHS, require_auth
from .config import settings
from .proxy import forward, get_client
from .rate_limit import rate_limit
from .routes import resolve


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Pre-warm the shared HTTP client
    get_client()
    yield
    client = get_client()
    await client.aclose()


app = FastAPI(
    title="AI Employee OS — API Gateway",
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/docs",
    openapi_url="/openapi.json",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ─── Health ───────────────────────────────────────────────────────────────────

@app.get("/health")
async def health():
    return {"status": "ok", "service": "api-gateway"}


# ─── Service health fan-out ────────────────────────────────────────────────────

@app.get("/health/services")
async def health_services(_: dict = Depends(require_auth)):
    """Check health of all downstream services."""
    services = {
        "auth": settings.AUTH_SERVICE_URL,
        "tasks": settings.TASK_SERVICE_URL,
        "memory": settings.MEMORY_SERVICE_URL,
        "github": settings.GITHUB_SERVICE_URL,
        "execution": settings.EXECUTION_SERVICE_URL,
        "supervisor": settings.SUPERVISOR_URL,
        "pm-agent": settings.PM_AGENT_URL,
        "backend-agent": settings.BACKEND_AGENT_URL,
        "frontend-agent": settings.FRONTEND_AGENT_URL,
        "qa-agent": settings.QA_AGENT_URL,
        "security-agent": settings.SECURITY_AGENT_URL,
        "reviewer-agent": settings.REVIEWER_AGENT_URL,
    }
    client = get_client()
    results = {}
    for name, base_url in services.items():
        try:
            r = await client.get(f"{base_url}/health", timeout=3.0)
            results[name] = "healthy" if r.status_code == 200 else f"unhealthy ({r.status_code})"
        except Exception as e:
            results[name] = f"unreachable ({type(e).__name__})"
    return results


# ─── Universal catch-all proxy ────────────────────────────────────────────────

@app.api_route(
    "/{full_path:path}",
    methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
)
async def proxy(
    request: Request,
    full_path: str,
    _auth: dict = Depends(require_auth),
    _rate: None = Depends(rate_limit),
):
    path = "/" + full_path
    target_url = resolve(path)

    if target_url is None:
        return JSONResponse(
            status_code=404,
            content={"error": "No route found", "path": path},
        )

    # Inject user context headers for downstream services
    if hasattr(request.state, "user_id") and request.state.user_id:
        request.headers.__dict__["_list"].extend([
            (b"x-user-id", request.state.user_id.encode()),
            (b"x-org-id", request.state.org_id.encode()),
            (b"x-user-role", request.state.role.encode()),
        ])

    return await forward(request, target_url)


# ─── WebSocket proxy for real-time log streaming ──────────────────────────────

@app.websocket("/ws/tasks/{task_id}/logs")
async def ws_task_logs(websocket: WebSocket, task_id: str):
    """Proxy WebSocket connection to execution-service for live log streaming."""
    await websocket.accept()
    target = f"{settings.EXECUTION_SERVICE_URL.replace('http', 'ws')}/ws/tasks/{task_id}/logs"

    try:
        async with httpx.AsyncClient() as client:
            async with client.stream("GET", target.replace("ws://", "http://").replace("wss://", "https://")) as resp:
                async for chunk in resp.aiter_bytes():
                    await websocket.send_bytes(chunk)
    except (WebSocketDisconnect, httpx.ReadError):
        pass
    finally:
        try:
            await websocket.close()
        except Exception:
            pass
