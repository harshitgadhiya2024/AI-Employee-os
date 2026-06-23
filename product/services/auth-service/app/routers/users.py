"""User management routes: me, update, list org members, invite, role change."""

import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..database import get_db
from ..models import Organization, User
from ..schemas import InviteUserRequest, OrgOut, UserOut, UserUpdate, MessageResponse
from ..security import decode_token, hash_password

router = APIRouter(prefix="/users", tags=["users"])
security = HTTPBearer()
DB = Annotated[AsyncSession, Depends(get_db)]


async def get_current_user(
    credentials: Annotated[HTTPAuthorizationCredentials, Depends(security)],
    db: DB,
) -> User:
    try:
        payload = decode_token(credentials.credentials)
    except ValueError:
        raise HTTPException(status_code=401, detail="Invalid token")

    user = await db.get(User, uuid.UUID(payload.sub))
    if not user or not user.is_active:
        raise HTTPException(status_code=401, detail="User not found")
    return user


CurrentUser = Annotated[User, Depends(get_current_user)]


@router.get("/me", response_model=UserOut)
async def get_me(current_user: CurrentUser):
    return current_user


@router.patch("/me", response_model=UserOut)
async def update_me(body: UserUpdate, current_user: CurrentUser, db: DB):
    if body.full_name is not None:
        current_user.full_name = body.full_name
    db.add(current_user)
    return current_user


@router.get("/org", response_model=list[UserOut])
async def list_org_members(current_user: CurrentUser, db: DB):
    result = await db.execute(
        select(User).where(User.org_id == current_user.org_id, User.is_active == True)
    )
    return result.scalars().all()


@router.post("/invite", response_model=MessageResponse)
async def invite_user(body: InviteUserRequest, current_user: CurrentUser, db: DB):
    if current_user.role not in ("owner", "manager", "admin"):
        raise HTTPException(status_code=403, detail="Insufficient permissions to invite users")

    existing = await db.scalar(select(User).where(User.email == body.email))
    if existing:
        raise HTTPException(status_code=409, detail="Email already registered")

    new_user = User(
        org_id=current_user.org_id,
        email=body.email,
        password_hash=hash_password("ChangeMe123!"),
        role=body.role,
    )
    db.add(new_user)
    return MessageResponse(message=f"Invited {body.email} as {body.role}")


@router.patch("/{user_id}/role", response_model=UserOut)
async def update_user_role(user_id: uuid.UUID, body: UserUpdate, current_user: CurrentUser, db: DB):
    if current_user.role not in ("owner", "admin"):
        raise HTTPException(status_code=403, detail="Only owners and admins can change roles")

    target = await db.get(User, user_id)
    if not target:
        raise HTTPException(status_code=404, detail="User not found")
    if target.org_id != current_user.org_id:
        raise HTTPException(status_code=403, detail="User is not in your organization")

    if body.role is not None:
        target.role = body.role
    if body.full_name is not None:
        target.full_name = body.full_name
    if body.is_active is not None:
        target.is_active = body.is_active
    db.add(target)
    return target


@router.get("/org/info", response_model=OrgOut)
async def get_org_info(current_user: CurrentUser, db: DB):
    org = await db.get(Organization, current_user.org_id)
    if not org:
        raise HTTPException(status_code=404, detail="Organization not found")
    return org


@router.post("/validate", response_model=UserOut)
async def validate_token(current_user: CurrentUser):
    return current_user
