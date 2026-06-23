"""GitHub OAuth — each company connects their own GitHub account."""

import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, Header, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..config import GITHUB_OAUTH_CLIENT_ID
from ..database import get_db
from ..github_client import exchange_oauth_code, gh_api, oauth_authorize_url
from ..models import GitHubInstallation
from ..schemas import ConnectUrlOut, InstallationOut, OAuthCompleteIn

router = APIRouter(prefix="/oauth", tags=["oauth"])
DB = Annotated[AsyncSession, Depends(get_db)]


def _org_id(x_org_id: str = Header(...)) -> uuid.UUID:
    return uuid.UUID(x_org_id)


@router.get("/connect-url", response_model=ConnectUrlOut)
async def get_oauth_connect_url(org_id: uuid.UUID = Depends(_org_id)):
    if not GITHUB_OAUTH_CLIENT_ID:
        raise HTTPException(503, "GitHub OAuth is not configured.")
    return ConnectUrlOut(url=oauth_authorize_url(str(org_id)), app_slug="github")


@router.post("/complete", response_model=InstallationOut)
async def complete_oauth(
    body: OAuthCompleteIn,
    db: DB,
    org_id: uuid.UUID = Depends(_org_id),
):
    if body.state != str(org_id):
        raise HTTPException(400, "Organization mismatch — please try connecting again.")

    try:
        token_data = await exchange_oauth_code(body.code)
    except ValueError as exc:
        raise HTTPException(400, str(exc)) from exc

    access_token = token_data["access_token"]
    user = await gh_api("GET", "/user", token=access_token)

    existing = await db.scalar(
        select(GitHubInstallation).where(GitHubInstallation.org_id == org_id)
    )
    if existing:
        existing.github_user_id = user.get("id")
        existing.github_account_login = user.get("login", "")
        existing.github_account_type = user.get("type", "User")
        existing.access_token = access_token
        existing.refresh_token = token_data.get("refresh_token")
        db.add(existing)
        await db.flush()
        await db.refresh(existing)
        return existing

    inst = GitHubInstallation(
        org_id=org_id,
        github_user_id=user.get("id"),
        github_account_login=user.get("login", ""),
        github_account_type=user.get("type", "User"),
        access_token=access_token,
        refresh_token=token_data.get("refresh_token"),
    )
    db.add(inst)
    await db.flush()
    await db.refresh(inst)
    return inst
