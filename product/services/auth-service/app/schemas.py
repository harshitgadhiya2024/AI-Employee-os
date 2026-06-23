"""Pydantic schemas for request/response validation."""

import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, EmailStr, field_validator


# ─── Org ──────────────────────────────────────────────────────────────────────

class OrgCreate(BaseModel):
    name: str
    slug: str

    @field_validator("slug")
    @classmethod
    def slug_format(cls, v: str) -> str:
        import re
        if not re.match(r'^[a-z0-9-]+$', v):
            raise ValueError("Slug must be lowercase letters, numbers, and hyphens only")
        return v


class OrgOut(BaseModel):
    id: uuid.UUID
    name: str
    slug: str
    plan: str
    is_active: bool
    created_at: datetime
    suspended_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class OrgWithStats(OrgOut):
    user_count: int = 0


# ─── User ─────────────────────────────────────────────────────────────────────

class UserRegister(BaseModel):
    email: EmailStr
    password: str
    full_name: Optional[str] = None
    org_name: str
    org_slug: str

    @field_validator("org_slug")
    @classmethod
    def slug_format(cls, v: str) -> str:
        import re
        if not re.match(r'^[a-z0-9-]+$', v):
            raise ValueError("org_slug must be lowercase letters, numbers, and hyphens only")
        return v

    @field_validator("password")
    @classmethod
    def password_strength(cls, v: str) -> str:
        if len(v) < 8:
            raise ValueError("Password must be at least 8 characters")
        return v


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    id: uuid.UUID
    email: str
    full_name: Optional[str]
    role: str
    org_id: uuid.UUID
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True


class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    role: Optional[str] = None
    is_active: Optional[bool] = None


# ─── Auth tokens ──────────────────────────────────────────────────────────────

class TokenPair(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int


class LoginResponse(BaseModel):
    """Full login response: token + user + org info."""
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int
    user: "UserWithOrg"


class UserWithOrg(BaseModel):
    id: str
    email: str
    name: Optional[str]
    role: str
    org_id: str
    org_name: str
    org_slug: str

    class Config:
        from_attributes = True


class RefreshRequest(BaseModel):
    refresh_token: str


class TokenPayload(BaseModel):
    sub: str
    org_id: str
    role: str
    exp: int


# ─── Invite ───────────────────────────────────────────────────────────────────

class InviteUserRequest(BaseModel):
    email: EmailStr
    role: str = "member"


# ─── SuperAdmin ───────────────────────────────────────────────────────────────

class SuperAdminLogin(BaseModel):
    email: EmailStr
    password: str


class SuperAdminOut(BaseModel):
    id: uuid.UUID
    email: str
    full_name: Optional[str]
    role: str
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True


class SuperAdminCreate(BaseModel):
    email: EmailStr
    password: str
    full_name: Optional[str] = None
    role: str = "support"

    @field_validator("role")
    @classmethod
    def valid_role(cls, v: str) -> str:
        allowed = ("owner", "support", "billing", "readonly")
        if v not in allowed:
            raise ValueError(f"Role must be one of {allowed}")
        return v

    @field_validator("password")
    @classmethod
    def password_strength(cls, v: str) -> str:
        if len(v) < 8:
            raise ValueError("Password must be at least 8 characters")
        return v


class SuperAdminUpdate(BaseModel):
    full_name: Optional[str] = None
    role: Optional[str] = None
    is_active: Optional[bool] = None


class SuperAdminTokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int
    admin: SuperAdminOut


class SuperAdminTokenPayload(BaseModel):
    sub: str
    role: str
    exp: int


class OrgSuspendRequest(BaseModel):
    reason: Optional[str] = None


class OrgPlanUpdate(BaseModel):
    plan: str

    @field_validator("plan")
    @classmethod
    def valid_plan(cls, v: str) -> str:
        allowed = ("starter", "pro", "enterprise")
        if v not in allowed:
            raise ValueError(f"Plan must be one of {allowed}")
        return v


# ─── Generic responses ────────────────────────────────────────────────────────

class MessageResponse(BaseModel):
    message: str


class PlatformStats(BaseModel):
    total_orgs: int
    active_orgs: int
    suspended_orgs: int
    total_users: int
    total_super_admins: int
