"""SuperAdmin routes — completely separate from org-user auth."""

import uuid
from datetime import datetime, timezone
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ..database import get_db
from ..models import Organization, SuperAdmin, User
from ..schemas import (
    MessageResponse, OrgOut, OrgPlanUpdate, OrgSuspendRequest, OrgWithStats,
    PlatformStats, SuperAdminCreate, SuperAdminLogin, SuperAdminOut,
    SuperAdminTokenOut, SuperAdminUpdate,
)
from ..security import (
    create_superadmin_token, decode_superadmin_token,
    hash_password, verify_password,
)
from ..config import settings

router = APIRouter(prefix="/superadmin", tags=["superadmin"])
_bearer = HTTPBearer()
DB = Annotated[AsyncSession, Depends(get_db)]


# ── Dependency: authenticate superadmin from Bearer token ─────────────────────

async def get_current_superadmin(
    credentials: Annotated[HTTPAuthorizationCredentials, Depends(_bearer)],
    db: DB,
) -> SuperAdmin:
    try:
        payload = decode_superadmin_token(credentials.credentials)
    except ValueError:
        raise HTTPException(status_code=401, detail="Invalid superadmin token")

    admin = await db.get(SuperAdmin, uuid.UUID(payload.sub))
    if not admin or not admin.is_active:
        raise HTTPException(status_code=401, detail="SuperAdmin not found or disabled")
    return admin


def require_role(*roles: str):
    async def _check(admin: SuperAdmin = Depends(get_current_superadmin)):
        if admin.role not in roles:
            raise HTTPException(status_code=403, detail=f"Requires role: {roles}")
        return admin
    return _check


CurrentAdmin = Annotated[SuperAdmin, Depends(get_current_superadmin)]


# ─────────────────────────────────────────────────────────────────────────────
# AUTH
# ─────────────────────────────────────────────────────────────────────────────

@router.post("/login", response_model=SuperAdminTokenOut)
async def superadmin_login(body: SuperAdminLogin, db: DB):
    # Look up in super_admins table first
    admin = await db.scalar(select(SuperAdmin).where(SuperAdmin.email == body.email))
    if admin:
        if not admin.is_active:
            raise HTTPException(status_code=403, detail="Account is disabled")
        if not verify_password(body.password, admin.password_hash):
            raise HTTPException(status_code=401, detail="Invalid credentials")
    else:
        # Fall back to primary superadmin from env (bootstraps before any DB record)
        if body.email != settings.SUPERADMIN_EMAIL or body.password != settings.SUPERADMIN_PASSWORD:
            raise HTTPException(status_code=401, detail="Invalid credentials")
        # Auto-create the primary owner record on first login
        admin = SuperAdmin(
            email=settings.SUPERADMIN_EMAIL,
            password_hash=hash_password(settings.SUPERADMIN_PASSWORD),
            full_name="Platform Owner",
            role="owner",
        )
        db.add(admin)
        await db.flush()

    token, expires_in = create_superadmin_token(admin.id, admin.role)
    return SuperAdminTokenOut(access_token=token, expires_in=expires_in, admin=admin)


@router.get("/me", response_model=SuperAdminOut)
async def superadmin_me(current_admin: CurrentAdmin):
    return current_admin


# ─────────────────────────────────────────────────────────────────────────────
# SUPERADMIN TEAM MANAGEMENT (owner only)
# ─────────────────────────────────────────────────────────────────────────────

@router.get("/team", response_model=list[SuperAdminOut])
async def list_team(current_admin: CurrentAdmin, db: DB):
    result = await db.execute(select(SuperAdmin).order_by(SuperAdmin.created_at))
    return result.scalars().all()


@router.post("/team", response_model=SuperAdminOut, status_code=201,
             dependencies=[Depends(require_role("owner"))])
async def create_team_member(body: SuperAdminCreate, current_admin: CurrentAdmin, db: DB):
    existing = await db.scalar(select(SuperAdmin).where(SuperAdmin.email == body.email))
    if existing:
        raise HTTPException(status_code=409, detail="Email already registered")
    if body.role == "owner":
        raise HTTPException(status_code=403, detail="Cannot create another owner")

    admin = SuperAdmin(
        email=body.email,
        password_hash=hash_password(body.password),
        full_name=body.full_name,
        role=body.role,
        created_by_id=current_admin.id,
    )
    db.add(admin)
    await db.flush()
    return admin


@router.patch("/team/{admin_id}", response_model=SuperAdminOut,
              dependencies=[Depends(require_role("owner"))])
async def update_team_member(admin_id: uuid.UUID, body: SuperAdminUpdate, db: DB):
    admin = await db.get(SuperAdmin, admin_id)
    if not admin:
        raise HTTPException(status_code=404, detail="SuperAdmin not found")
    if admin.role == "owner" and body.role and body.role != "owner":
        raise HTTPException(status_code=403, detail="Cannot change owner role")

    if body.full_name is not None:
        admin.full_name = body.full_name
    if body.role is not None:
        admin.role = body.role
    if body.is_active is not None:
        admin.is_active = body.is_active
    db.add(admin)
    return admin


@router.delete("/team/{admin_id}", response_model=MessageResponse,
               dependencies=[Depends(require_role("owner"))])
async def delete_team_member(admin_id: uuid.UUID, current_admin: CurrentAdmin, db: DB):
    admin = await db.get(SuperAdmin, admin_id)
    if not admin:
        raise HTTPException(status_code=404, detail="SuperAdmin not found")
    if admin.role == "owner":
        raise HTTPException(status_code=403, detail="Cannot delete owner account")
    if admin.id == current_admin.id:
        raise HTTPException(status_code=403, detail="Cannot delete your own account")
    await db.delete(admin)
    return MessageResponse(message=f"Deleted {admin.email}")


# ─────────────────────────────────────────────────────────────────────────────
# PLATFORM STATS
# ─────────────────────────────────────────────────────────────────────────────

@router.get("/stats", response_model=PlatformStats)
async def platform_stats(current_admin: CurrentAdmin, db: DB):
    total_orgs = await db.scalar(select(func.count()).select_from(Organization))
    active_orgs = await db.scalar(select(func.count()).select_from(Organization).where(Organization.is_active == True))
    total_users = await db.scalar(select(func.count()).select_from(User))
    total_admins = await db.scalar(select(func.count()).select_from(SuperAdmin))
    return PlatformStats(
        total_orgs=total_orgs or 0,
        active_orgs=active_orgs or 0,
        suspended_orgs=(total_orgs or 0) - (active_orgs or 0),
        total_users=total_users or 0,
        total_super_admins=total_admins or 0,
    )


# ─────────────────────────────────────────────────────────────────────────────
# ORGANIZATION MANAGEMENT
# ─────────────────────────────────────────────────────────────────────────────

@router.get("/organizations", response_model=list[OrgWithStats])
async def list_organizations(current_admin: CurrentAdmin, db: DB):
    orgs = (await db.execute(select(Organization).order_by(Organization.created_at.desc()))).scalars().all()
    result = []
    for org in orgs:
        count = await db.scalar(
            select(func.count()).select_from(User).where(User.org_id == org.id, User.is_active == True)
        )
        result.append(OrgWithStats(
            id=org.id, name=org.name, slug=org.slug, plan=org.plan,
            is_active=org.is_active, created_at=org.created_at,
            suspended_at=org.suspended_at, user_count=count or 0,
        ))
    return result


@router.get("/organizations/{org_id}", response_model=OrgWithStats)
async def get_organization(org_id: uuid.UUID, current_admin: CurrentAdmin, db: DB):
    org = await db.get(Organization, org_id)
    if not org:
        raise HTTPException(status_code=404, detail="Organization not found")
    count = await db.scalar(
        select(func.count()).select_from(User).where(User.org_id == org.id)
    )
    return OrgWithStats(
        id=org.id, name=org.name, slug=org.slug, plan=org.plan,
        is_active=org.is_active, created_at=org.created_at,
        suspended_at=org.suspended_at, user_count=count or 0,
    )


@router.get("/organizations/{org_id}/users", response_model=list[dict])
async def get_org_users(org_id: uuid.UUID, current_admin: CurrentAdmin, db: DB):
    org = await db.get(Organization, org_id)
    if not org:
        raise HTTPException(status_code=404, detail="Organization not found")
    users = (await db.execute(
        select(User).where(User.org_id == org_id).order_by(User.created_at)
    )).scalars().all()
    return [
        {"id": str(u.id), "email": u.email, "full_name": u.full_name,
         "role": u.role, "is_active": u.is_active,
         "created_at": u.created_at.isoformat()}
        for u in users
    ]


@router.patch("/organizations/{org_id}/suspend", response_model=OrgOut,
              dependencies=[Depends(require_role("owner", "support"))])
async def suspend_organization(org_id: uuid.UUID, body: OrgSuspendRequest, db: DB):
    org = await db.get(Organization, org_id)
    if not org:
        raise HTTPException(status_code=404, detail="Organization not found")
    if not org.is_active:
        raise HTTPException(status_code=400, detail="Organization is already suspended")
    org.is_active = False
    org.suspended_at = datetime.now(timezone.utc)
    db.add(org)
    return org


@router.patch("/organizations/{org_id}/activate", response_model=OrgOut,
              dependencies=[Depends(require_role("owner", "support"))])
async def activate_organization(org_id: uuid.UUID, db: DB):
    org = await db.get(Organization, org_id)
    if not org:
        raise HTTPException(status_code=404, detail="Organization not found")
    org.is_active = True
    org.suspended_at = None
    db.add(org)
    return org


@router.patch("/organizations/{org_id}/plan", response_model=OrgOut,
              dependencies=[Depends(require_role("owner", "billing"))])
async def update_org_plan(org_id: uuid.UUID, body: OrgPlanUpdate, db: DB):
    org = await db.get(Organization, org_id)
    if not org:
        raise HTTPException(status_code=404, detail="Organization not found")
    org.plan = body.plan
    db.add(org)
    return org


@router.delete("/organizations/{org_id}", response_model=MessageResponse,
               dependencies=[Depends(require_role("owner"))])
async def delete_organization(org_id: uuid.UUID, db: DB):
    org = await db.get(Organization, org_id)
    if not org:
        raise HTTPException(status_code=404, detail="Organization not found")
    await db.delete(org)
    return MessageResponse(message=f"Organization '{org.name}' deleted permanently")
