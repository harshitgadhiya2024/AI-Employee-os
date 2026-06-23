"""GitHub OAuth + API client helpers."""

from urllib.parse import quote

import httpx

from .config import (
    FRONTEND_URL,
    GITHUB_OAUTH_CLIENT_ID,
    GITHUB_OAUTH_CLIENT_SECRET,
)

GH_API = "https://api.github.com"
OAUTH_SCOPES = "repo,read:org,read:user"


def oauth_callback_url() -> str:
    return f"{FRONTEND_URL}/org/mcp-connections/github/callback"


def oauth_authorize_url(org_id: str) -> str:
    """Build GitHub OAuth URL — each company signs in with their own GitHub account."""
    redirect_uri = quote(oauth_callback_url(), safe="")
    scopes = quote(OAUTH_SCOPES, safe="")
    return (
        f"https://github.com/login/oauth/authorize"
        f"?client_id={GITHUB_OAUTH_CLIENT_ID}"
        f"&redirect_uri={redirect_uri}"
        f"&scope={scopes}"
        f"&state={org_id}"
    )


async def exchange_oauth_code(code: str) -> dict:
    """Exchange OAuth authorization code for access token."""
    async with httpx.AsyncClient(timeout=30) as client:
        resp = await client.post(
            "https://github.com/login/oauth/access_token",
            headers={"Accept": "application/json"},
            json={
                "client_id": GITHUB_OAUTH_CLIENT_ID,
                "client_secret": GITHUB_OAUTH_CLIENT_SECRET,
                "code": code,
                "redirect_uri": oauth_callback_url(),
            },
        )
        resp.raise_for_status()
        data = resp.json()
        if "error" in data:
            raise ValueError(data.get("error_description", data["error"]))
        return data


async def gh_api(method: str, path: str, token: str, **kwargs) -> dict | list:
    """Make a GitHub API call using an OAuth access token."""
    async with httpx.AsyncClient(timeout=30) as client:
        resp = await client.request(
            method,
            f"{GH_API}{path}",
            headers={
                "Authorization": f"token {token}",
                "Accept": "application/vnd.github+json",
                "X-GitHub-Api-Version": "2022-11-28",
            },
            **kwargs,
        )
        resp.raise_for_status()
        if resp.status_code == 204:
            return {}
        return resp.json()
