"""Auth routes: register, login, refresh, logout, me."""

import re
import uuid
from datetime import datetime, timezone
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..database import get_db
from ..models import Organization, RefreshToken, User
from ..schemas import (
    LoginResponse, MessageResponse, RefreshRequest, TokenPair,
    UserLogin, UserOut, UserRegister, UserWithOrg,
)
from ..security import (
    create_access_token, create_refresh_token,
    decode_token, hash_password, hash_token, verify_password,
)

router = APIRouter(prefix="/auth", tags=["auth"])

DB = Annotated[AsyncSession, Depends(get_db)]


@router.post("/register", response_model=LoginResponse, status_code=status.HTTP_201_CREATED)
async def register(body: UserRegister, db: DB):
    existing = await db.scalar(select(User).where(User.email == body.email))
    if existing:
        raise HTTPException(status_code=409, detail="Email already registered")

    existing_org = await db.scalar(select(Organization).where(Organization.slug == body.org_slug))
    if existing_org:
        raise HTTPException(status_code=409, detail="Organization slug already taken")

    org = Organization(name=body.org_name, slug=body.org_slug)
    db.add(org)
    await db.flush()

    user = User(
        org_id=org.id,
        email=body.email,
        password_hash=hash_password(body.password),
        full_name=body.full_name,
        role="owner",
    )
    db.add(user)
    await db.flush()

    return await _issue_login_response(user, org, db)


@router.post("/login", response_model=LoginResponse)
async def login(body: UserLogin, db: DB):
    user = await db.scalar(select(User).where(User.email == body.email))
    if not user or not verify_password(body.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    if not user.is_active:
        raise HTTPException(status_code=403, detail="Account is disabled")

    org = await db.get(Organization, user.org_id)
    if not org:
        raise HTTPException(status_code=500, detail="Organization not found")
    if not org.is_active:
        raise HTTPException(status_code=403, detail="Your organization has been suspended. Contact support.")

    return await _issue_login_response(user, org, db)


@router.post("/refresh", response_model=TokenPair)
async def refresh_token(body: RefreshRequest, db: DB):
    try:
        payload = decode_token(body.refresh_token)
    except ValueError:
        raise HTTPException(status_code=401, detail="Invalid refresh token")

    token_hash = hash_token(body.refresh_token)
    stored = await db.scalar(
        select(RefreshToken).where(
            RefreshToken.user_id == uuid.UUID(payload.sub),
            RefreshToken.token_hash == token_hash,
        )
    )
    if not stored or stored.expires_at.replace(tzinfo=timezone.utc) < datetime.now(timezone.utc):
        raise HTTPException(status_code=401, detail="Refresh token expired or revoked")

    await db.delete(stored)

    user = await db.get(User, uuid.UUID(payload.sub))
    if not user or not user.is_active:
        raise HTTPException(status_code=401, detail="User not found or disabled")

    access_token, expires_in = create_access_token(user.id, user.org_id, user.role)
    raw_refresh, refresh_expires = create_refresh_token(user.id)
    rt = RefreshToken(user_id=user.id, token_hash=hash_token(raw_refresh), expires_at=refresh_expires)
    db.add(rt)
    return TokenPair(access_token=access_token, refresh_token=raw_refresh, expires_in=expires_in)


@router.post("/logout", response_model=MessageResponse)
async def logout(body: RefreshRequest, db: DB):
    try:
        payload = decode_token(body.refresh_token)
        token_hash = hash_token(body.refresh_token)
        stored = await db.scalar(
            select(RefreshToken).where(
                RefreshToken.user_id == uuid.UUID(payload.sub),
                RefreshToken.token_hash == token_hash,
            )
        )
        if stored:
            await db.delete(stored)
    except Exception:
        pass
    return MessageResponse(message="Logged out")


# ── Internal helpers ──────────────────────────────────────────────────────────

async def _issue_login_response(user: User, org: Organization, db: AsyncSession) -> LoginResponse:
    access_token, expires_in = create_access_token(user.id, user.org_id, user.role)
    raw_refresh, refresh_expires = create_refresh_token(user.id)

    rt = RefreshToken(
        user_id=user.id,
        token_hash=hash_token(raw_refresh),
        expires_at=refresh_expires,
    )
    db.add(rt)

    return LoginResponse(
        access_token=access_token,
        refresh_token=raw_refresh,
        expires_in=expires_in,
        user=UserWithOrg(
            id=str(user.id),
            email=user.email,
            name=user.full_name,
            role=user.role,
            org_id=str(user.org_id),
            org_name=org.name,
            org_slug=org.slug,
        ),
    )
