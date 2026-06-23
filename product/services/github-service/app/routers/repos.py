"""Repository operations — branches, commits, PRs, file writes."""

import base64
import uuid
from typing import Annotated, List, Optional

import httpx
from fastapi import APIRouter, Depends, Header, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..config import EXECUTION_SERVICE_URL
from ..database import get_db
from ..github_client import gh_api
from ..repo_init import initialize_empty_repo, is_missing_branch_clone_error
from ..models import GitHubInstallation, GitHubRepo
from ..schemas import (
    AccessibleRepoOut,
    BranchCreate, BranchOut, CommitOut,
    FileContent, PRCreate, PROut,
    ProjectSetupIn, ProjectSetupOut,
    RepoCreate, RepoOut,
)

router = APIRouter(prefix="/repos", tags=["repos"])
DB = Annotated[AsyncSession, Depends(get_db)]


def _org_id(x_org_id: str = Header(...)) -> uuid.UUID:
    return uuid.UUID(x_org_id)


def _gh_error(e: httpx.HTTPStatusError) -> HTTPException:
    return HTTPException(status_code=e.response.status_code, detail=e.response.text[:200])


async def _get_connection(db: AsyncSession, org_id: uuid.UUID) -> GitHubInstallation:
    inst = await db.scalar(
        select(GitHubInstallation).where(GitHubInstallation.org_id == org_id)
    )
    if not inst or not inst.access_token:
        raise HTTPException(404, "No GitHub account connected — connect via MCP Connections")
    return inst


@router.get("/accessible", response_model=List[AccessibleRepoOut])
async def list_accessible_repos(
    db: DB,
    org_id: uuid.UUID = Depends(_org_id),
    per_page: int = Query(100, le=100),
    page: int = Query(1, ge=1),
):
    """List all GitHub repos this company's connected account can access."""
    inst = await _get_connection(db, org_id)
    try:
        data = await gh_api(
            "GET",
            "/user/repos",
            token=inst.access_token,
            params={
                "affiliation": "owner,collaborator,organization_member",
                "per_page": per_page,
                "page": page,
                "sort": "updated",
            },
        )
        repos = data if isinstance(data, list) else []
    except httpx.HTTPStatusError as e:
        raise _gh_error(e)

    return [
        AccessibleRepoOut(
            id=r["id"],
            full_name=r["full_name"],
            private=r.get("private", False),
            default_branch=r.get("default_branch", "main"),
            description=r.get("description"),
            html_url=r.get("html_url", ""),
            language=r.get("language"),
            updated_at=r.get("updated_at"),
        )
        for r in repos
    ]


@router.post("/setup-project", response_model=ProjectSetupOut)
async def setup_project(body: ProjectSetupIn, db: DB, org_id: uuid.UUID = Depends(_org_id)):
    """Clone the company's GitHub repo into the execution workspace for a new project."""
    inst = await _get_connection(db, org_id)

    branch = body.default_branch or "main"
    try:
        repo_meta = await gh_api("GET", f"/repos/{body.full_name}", token=inst.access_token)
        branch = repo_meta.get("default_branch") or branch
    except httpx.HTTPStatusError:
        repo_meta = {}

    branch, initialized = await initialize_empty_repo(
        body.full_name,
        branch,
        inst.access_token,
        repo_title=body.project_name,
        description=body.project_description,
    )

    clone_url = f"https://oauth2:{inst.access_token}@github.com/{body.full_name}.git"

    async def _clone() -> dict:
        async with httpx.AsyncClient(timeout=300) as client:
            resp = await client.post(
                f"{EXECUTION_SERVICE_URL}/execute/clone-repo",
                json={
                    "org_id": str(org_id),
                    "project_id": str(body.project_id),
                    "repo_url": clone_url,
                    "branch": branch,
                },
            )
            if resp.status_code >= 400:
                detail = (
                    resp.json().get("detail", "Clone failed")
                    if resp.headers.get("content-type", "").startswith("application/json")
                    else resp.text
                )
                raise HTTPException(resp.status_code, detail)
            return resp.json()

    try:
        data = await _clone()
    except HTTPException as exc:
        detail = str(exc.detail)
        if is_missing_branch_clone_error(detail):
            branch, initialized = await initialize_empty_repo(
                body.full_name,
                branch,
                inst.access_token,
                repo_title=body.project_name,
                description=body.project_description,
            )
            data = await _clone()
        else:
            raise

    # Register repo link for agents
    existing = await db.scalar(
        select(GitHubRepo).where(
            GitHubRepo.org_id == org_id,
            GitHubRepo.project_id == body.project_id,
        )
    )
    if not existing:
        try:
            repo_meta = await gh_api("GET", f"/repos/{body.full_name}", token=inst.access_token)
        except httpx.HTTPStatusError:
            repo_meta = {}
        db.add(GitHubRepo(
            org_id=org_id,
            project_id=body.project_id,
            github_user_id=inst.github_user_id,
            full_name=body.full_name,
            default_branch=repo_meta.get("default_branch", body.default_branch),
            repo_metadata={
                "html_url": body.repo_url or repo_meta.get("html_url"),
                "private": repo_meta.get("private"),
            },
        ))
        await db.flush()

    return ProjectSetupOut(
        success=data.get("success", False),
        workspace_path=data.get("workspace_path"),
        branch=data.get("branch", branch),
        message=(
            "Empty repository initialized with README.md, then cloned"
            if initialized
            else data.get("message", "Repository cloned")
        ),
        initialized_repo=initialized,
    )


@router.post("", response_model=RepoOut, status_code=201)
async def register_repo(body: RepoCreate, db: DB, org_id: uuid.UUID = Depends(_org_id)):
    inst = await _get_connection(db, org_id)
    try:
        data = await gh_api("GET", f"/repos/{body.full_name}", token=inst.access_token)
    except httpx.HTTPStatusError as e:
        raise _gh_error(e)

    repo = GitHubRepo(
        org_id=org_id,
        project_id=body.project_id,
        github_user_id=inst.github_user_id,
        full_name=body.full_name,
        default_branch=data.get("default_branch", body.default_branch),
        repo_metadata={
            "github_id": data.get("id"),
            "private": data.get("private"),
            "description": data.get("description"),
            "language": data.get("language"),
            "stars": data.get("stargazers_count"),
        },
    )
    db.add(repo)
    await db.flush()
    await db.refresh(repo)
    return repo


@router.get("", response_model=List[RepoOut])
async def list_repos(
    db: DB,
    org_id: uuid.UUID = Depends(_org_id),
    project_id: Optional[uuid.UUID] = Query(None),
):
    q = select(GitHubRepo).where(GitHubRepo.org_id == org_id)
    if project_id:
        q = q.where(GitHubRepo.project_id == project_id)
    result = await db.execute(q)
    return result.scalars().all()


@router.post("/branches", response_model=BranchOut)
async def create_branch(body: BranchCreate, db: DB, org_id: uuid.UUID = Depends(_org_id)):
    inst = await _get_connection(db, org_id)
    try:
        ref_data = await gh_api("GET", f"/repos/{body.repo_full_name}/git/ref/heads/{body.from_branch}", token=inst.access_token)
        sha = ref_data["object"]["sha"]
        await gh_api("POST", f"/repos/{body.repo_full_name}/git/refs",
            token=inst.access_token, json={"ref": f"refs/heads/{body.branch_name}", "sha": sha})
    except httpx.HTTPStatusError as e:
        raise _gh_error(e)
    return BranchOut(name=body.branch_name, sha=sha, repo=body.repo_full_name)


@router.get("/branches", response_model=List[BranchOut])
async def list_branches(
    repo_full_name: str,
    db: DB,
    org_id: uuid.UUID = Depends(_org_id),
):
    inst = await _get_connection(db, org_id)
    try:
        data = await gh_api("GET", f"/repos/{repo_full_name}/branches", token=inst.access_token)
    except httpx.HTTPStatusError as e:
        raise _gh_error(e)
    return [BranchOut(name=b["name"], sha=b["commit"]["sha"], repo=repo_full_name) for b in data]


@router.get("/commits", response_model=List[CommitOut])
async def list_commits(
    repo_full_name: str,
    db: DB,
    org_id: uuid.UUID = Depends(_org_id),
    branch: str = Query("main"),
    per_page: int = Query(20, le=100),
):
    inst = await _get_connection(db, org_id)
    try:
        data = await gh_api("GET", f"/repos/{repo_full_name}/commits", token=inst.access_token,
            params={"sha": branch, "per_page": per_page})
    except httpx.HTTPStatusError as e:
        raise _gh_error(e)
    return [
        CommitOut(
            sha=c["sha"],
            message=c["commit"]["message"].split("\n")[0],
            author=c["commit"]["author"]["name"],
            date=c["commit"]["author"]["date"],
            url=c["html_url"],
        )
        for c in data
    ]


@router.post("/pulls", response_model=PROut, status_code=201)
async def create_pull_request(body: PRCreate, db: DB, org_id: uuid.UUID = Depends(_org_id)):
    inst = await _get_connection(db, org_id)
    try:
        data = await gh_api("POST", f"/repos/{body.repo_full_name}/pulls", token=inst.access_token, json={
            "title": body.title, "body": body.body,
            "head": body.head, "base": body.base, "draft": body.draft,
        })
    except httpx.HTTPStatusError as e:
        raise _gh_error(e)
    return PROut(
        number=data["number"],
        title=data["title"],
        state=data["state"],
        url=data["html_url"],
        head=data["head"]["ref"],
        base=data["base"]["ref"],
        draft=data.get("draft", False),
        created_at=data["created_at"],
    )


@router.get("/pulls", response_model=List[PROut])
async def list_pull_requests(
    repo_full_name: str,
    db: DB,
    org_id: uuid.UUID = Depends(_org_id),
    state: str = Query("open"),
):
    inst = await _get_connection(db, org_id)
    try:
        data = await gh_api("GET", f"/repos/{repo_full_name}/pulls", token=inst.access_token,
            params={"state": state, "per_page": 30})
    except httpx.HTTPStatusError as e:
        raise _gh_error(e)
    return [
        PROut(
            number=pr["number"],
            title=pr["title"],
            state=pr["state"],
            url=pr["html_url"],
            head=pr["head"]["ref"],
            base=pr["base"]["ref"],
            draft=pr.get("draft", False),
            created_at=pr["created_at"],
        )
        for pr in data
    ]


@router.post("/files", status_code=201)
async def create_or_update_file(body: FileContent, db: DB, org_id: uuid.UUID = Depends(_org_id)):
    inst = await _get_connection(db, org_id)
    encoded = base64.b64encode(body.content.encode()).decode()
    payload: dict = {
        "message": body.message,
        "content": encoded,
        "branch": body.branch,
    }
    if body.sha:
        payload["sha"] = body.sha

    try:
        data = await gh_api("PUT", f"/repos/{body.repo_full_name}/contents/{body.path}",
            token=inst.access_token, json=payload)
    except httpx.HTTPStatusError as e:
        raise _gh_error(e)
    return {
        "path": body.path,
        "sha": data["content"]["sha"],
        "url": data["content"]["html_url"],
        "commit_sha": data["commit"]["sha"],
    }


@router.get("/files")
async def get_file(
    repo_full_name: str,
    path: str,
    db: DB,
    org_id: uuid.UUID = Depends(_org_id),
    branch: str = Query("main"),
):
    inst = await _get_connection(db, org_id)
    try:
        data = await gh_api("GET", f"/repos/{repo_full_name}/contents/{path}",
            token=inst.access_token, params={"ref": branch})
    except httpx.HTTPStatusError as e:
        raise _gh_error(e)
    content = base64.b64decode(data["content"].replace("\n", "")).decode("utf-8", errors="replace")
    return {
        "path": path,
        "sha": data["sha"],
        "content": content,
        "size": data["size"],
        "url": data["html_url"],
    }
