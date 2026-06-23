"""JWT validation middleware — attaches user context to every authenticated request."""

from __future__ import annotations

import time
import uuid

from jose import JWTError, jwt
from fastapi import HTTPException, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from .config import settings

bearer_scheme = HTTPBearer(auto_error=False)

# Routes that do NOT require authentication
PUBLIC_PATHS = {
    "/health",
    "/docs",
    "/openapi.json",
    "/redoc",
    "/auth/register",
    "/auth/login",
    "/auth/refresh",
    "/webhooks/github",
    "/webhooks/slack",
}


def _decode(token: str) -> dict:
    return jwt.decode(token, settings.JWT_SECRET_KEY, algorithms=[settings.JWT_ALGORITHM])


async def require_auth(request: Request) -> dict:
    """FastAPI dependency — validates Bearer JWT and returns payload dict."""
    path = request.url.path

    # Strip leading /api/vX prefix for public path matching
    stripped = path.removeprefix("/api/v1")
    if stripped in PUBLIC_PATHS or path in PUBLIC_PATHS:
        return {}

    auth_header = request.headers.get("Authorization", "")
    if not auth_header.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing authorization token")

    token = auth_header.removeprefix("Bearer ").strip()
    try:
        payload = _decode(token)
    except JWTError as e:
        raise HTTPException(status_code=401, detail=f"Invalid token: {e}")

    if payload.get("exp", 0) < time.time():
        raise HTTPException(status_code=401, detail="Token expired")

    # Attach decoded user context to request state
    request.state.user_id = payload.get("sub")
    request.state.org_id = payload.get("org_id")
    request.state.role = payload.get("role", "member")

    return payload
