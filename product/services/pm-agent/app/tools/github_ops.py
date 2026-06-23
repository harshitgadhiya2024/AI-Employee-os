"""GitHub operations for PM agent — branches, file writes, PRs via github-service."""

import httpx
from ..config import GITHUB_SERVICE_URL


class GitHubOps:
    def __init__(self, org_id: str):
        self.org_id = org_id
        self.headers = {"X-Org-Id": org_id, "Content-Type": "application/json"}

    async def get_default_repo(self) -> str | None:
        """Return the first connected repo full_name (owner/repo) for this org."""
        async with httpx.AsyncClient(timeout=30) as client:
            r = await client.get(
                f"{GITHUB_SERVICE_URL}/repos",
                headers=self.headers,
            )
            if r.status_code == 200:
                repos = r.json()
                if repos:
                    return repos[0].get("full_name")
        return None

    async def create_branch(self, repo_full_name: str, branch_name: str, from_branch: str = "main") -> dict:
        async with httpx.AsyncClient(timeout=30) as client:
            r = await client.post(
                f"{GITHUB_SERVICE_URL}/repos/branches",
                headers=self.headers,
                json={
                    "repo_full_name": repo_full_name,
                    "branch_name": branch_name,
                    "from_branch": from_branch,
                },
            )
            r.raise_for_status()
            return r.json()

    async def write_file(
        self,
        repo_full_name: str,
        path: str,
        content: str,
        branch: str,
        commit_message: str,
    ) -> dict:
        async with httpx.AsyncClient(timeout=30) as client:
            r = await client.post(
                f"{GITHUB_SERVICE_URL}/repos/files",
                headers=self.headers,
                json={
                    "repo_full_name": repo_full_name,
                    "path": path,
                    "content": content,
                    "message": commit_message,
                    "branch": branch,
                },
            )
            r.raise_for_status()
            return r.json()

    async def create_pr(
        self,
        repo_full_name: str,
        title: str,
        body: str,
        head: str,
        base: str = "main",
    ) -> dict:
        async with httpx.AsyncClient(timeout=30) as client:
            r = await client.post(
                f"{GITHUB_SERVICE_URL}/repos/pull-requests",
                headers=self.headers,
                json={
                    "repo_full_name": repo_full_name,
                    "title": title,
                    "body": body,
                    "head": head,
                    "base": base,
                    "draft": False,
                },
            )
            r.raise_for_status()
            return r.json()
