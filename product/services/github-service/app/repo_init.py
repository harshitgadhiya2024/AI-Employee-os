"""Initialize empty GitHub repositories before workspace clone."""

import asyncio
import base64

import httpx

from .github_client import gh_api

INITIAL_COMMIT_MESSAGE = "Initial commit"


def readme_content(repo_title: str, description: str | None = None) -> str:
    lines = [f"# {repo_title}", ""]
    if description and description.strip():
        lines.extend([description.strip(), ""])
    lines.append("Initial commit created by AI Employee OS.")
    return "\n".join(lines) + "\n"


async def branch_exists(full_name: str, branch: str, token: str) -> bool:
    try:
        await gh_api("GET", f"/repos/{full_name}/git/ref/heads/{branch}", token=token)
        return True
    except httpx.HTTPStatusError as exc:
        # Empty repos return 409; missing branches return 404.
        if exc.response.status_code in (404, 409):
            return False
        raise


async def initialize_empty_repo(
    full_name: str,
    branch: str,
    token: str,
    *,
    repo_title: str | None = None,
    description: str | None = None,
) -> tuple[str, bool]:
    """Create README.md + first commit when the repo has no branch yet.

    Returns (branch_used, was_initialized).
    """
    if await branch_exists(full_name, branch, token):
        return branch, False

    title = repo_title or full_name.split("/")[-1].replace("-", " ").replace("_", " ")
    encoded = base64.b64encode(readme_content(title, description).encode()).decode()

    try:
        await gh_api(
            "PUT",
            f"/repos/{full_name}/contents/README.md",
            token=token,
            json={
                "message": INITIAL_COMMIT_MESSAGE,
                "content": encoded,
                "branch": branch,
            },
        )
    except httpx.HTTPStatusError as exc:
        # Branch may have been created between checks; proceed if ref now exists.
        if exc.response.status_code not in (409, 422) or not await branch_exists(full_name, branch, token):
            raise

    # GitHub may need a moment before the new ref is cloneable.
    for _ in range(5):
        if await branch_exists(full_name, branch, token):
            break
        await asyncio.sleep(1)

    return branch, True


def is_missing_branch_clone_error(detail: str) -> bool:
    lowered = detail.lower()
    markers = (
        "remote branch",
        "not found in upstream",
        "repository is empty",
        "could not find remote branch",
        "does not exist",
        "no commits",
    )
    return any(m in lowered for m in markers)
