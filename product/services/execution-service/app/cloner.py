"""Clone GitHub repositories into the execution workspace."""

import asyncio
import shutil
import time
from pathlib import Path

from .config import WORKSPACE_ROOT


async def clone_repository(
    org_id: str,
    project_id: str,
    repo_url: str,
    branch: str = "main",
    timeout: int = 300,
) -> dict:
    dest = Path(WORKSPACE_ROOT) / org_id / project_id
    if dest.exists():
        shutil.rmtree(dest)
    dest.parent.mkdir(parents=True, exist_ok=True)

    start = time.monotonic()
    proc = await asyncio.create_subprocess_exec(
        "git",
        "clone",
        "--depth",
        "1",
        "--branch",
        branch,
        repo_url,
        str(dest),
        stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.PIPE,
    )
    try:
        stdout, stderr = await asyncio.wait_for(proc.communicate(), timeout=timeout)
    except asyncio.TimeoutError:
        proc.kill()
        raise RuntimeError(f"Git clone timed out after {timeout}s")

    duration_ms = int((time.monotonic() - start) * 1000)
    stderr_text = stderr.decode(errors="replace")
    stdout_text = stdout.decode(errors="replace")

    if proc.returncode != 0:
        # Sanitize token from error output
        safe_err = stderr_text.replace(repo_url.split("@")[-1] if "@" in repo_url else repo_url, "[repo]")
        raise RuntimeError(safe_err.strip() or "Git clone failed")

    return {
        "success": True,
        "workspace_path": str(dest),
        "branch": branch,
        "message": f"Cloned to {dest} in {duration_ms}ms",
        "stdout": stdout_text[:500],
    }
