"""GitHub OAuth connection status for each company org."""

import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, Header, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..config import FRONTEND_URL, GITHUB_OAUTH_CLIENT_ID
from ..database import get_db
from ..github_client import oauth_authorize_url, oauth_callback_url
from ..models import GitHubInstallation
from ..schemas import ConnectUrlOut, InstallationStatusOut

router = APIRouter(prefix="/installations", tags=["installations"])
DB = Annotated[AsyncSession, Depends(get_db)]


def _org_id(x_org_id: str = Header(...)) -> uuid.UUID:
    return uuid.UUID(x_org_id)


@router.get("/connect-url", response_model=ConnectUrlOut)
async def get_connect_url(org_id: uuid.UUID = Depends(_org_id)):
    """Return GitHub OAuth URL so each company connects their own GitHub account."""
    if not GITHUB_OAUTH_CLIENT_ID:
        raise HTTPException(503, "GitHub OAuth is not configured. Set GITHUB_OAUTH_CLIENT_ID.")
    return ConnectUrlOut(url=oauth_authorize_url(str(org_id)), app_slug="github")


@router.get("/setup-status")
async def get_setup_status():
    """Return OAuth callback URL companies must register in their GitHub OAuth App."""
    return {
        "oauth_configured": bool(GITHUB_OAUTH_CLIENT_ID),
        "oauth_callback_url": oauth_callback_url(),
        "frontend_url": FRONTEND_URL,
        "instructions": (
            "Create a GitHub OAuth App and set Authorization callback URL to oauth_callback_url. "
            "Each company connects their own GitHub account via MCP Connections."
        ),
    }


@router.get("/status", response_model=InstallationStatusOut)
async def get_installation_status(db: DB, org_id: uuid.UUID = Depends(_org_id)):
    inst = await db.scalar(
        select(GitHubInstallation).where(GitHubInstallation.org_id == org_id)
    )
    if not inst:
        return InstallationStatusOut(connected=False)
    return InstallationStatusOut(connected=True, installation=inst)


@router.delete("", status_code=204)
async def remove_installation(db: DB, org_id: uuid.UUID = Depends(_org_id)):
    inst = await db.scalar(
        select(GitHubInstallation).where(GitHubInstallation.org_id == org_id)
    )
    if not inst:
        raise HTTPException(404, "No GitHub account connected for this org")
    await db.delete(inst)
