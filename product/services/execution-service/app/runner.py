"""Docker sandbox runner — uses docker Python SDK with put_archive (no volume mounts)."""

import io
import tarfile
import time
import uuid

from .config import EXECUTION_TIMEOUT, MAX_OUTPUT_BYTES
from .schemas import FileInput, RunResult


def _build_tar(files: list[FileInput]) -> bytes:
    """Create a tar archive of all workspace files."""
    buf = io.BytesIO()
    with tarfile.open(fileobj=buf, mode="w") as tar:
        for f in files:
            raw = f.content.encode("utf-8")
            info = tarfile.TarInfo(name=f.path.lstrip("/"))
            info.size = len(raw)
            tar.addfile(info, io.BytesIO(raw))
    return buf.getvalue()


async def run_in_sandbox(
    job_id: uuid.UUID,
    files: list[FileInput],
    command: str,
    image: str = "python:3.12-slim",
    timeout: int | None = None,
) -> RunResult:
    """
    Copy files into a Docker container via put_archive, run command, return output.
    No volume mounts — avoids macOS Docker Desktop path-sharing restrictions.
    """
    import asyncio
    import docker as docker_sdk  # docker==7.1.0

    timeout = timeout or EXECUTION_TIMEOUT
    start = time.monotonic()

    def _run_sync() -> RunResult:
        client = docker_sdk.from_env()
        container = None
        try:
            container = client.containers.create(
                image=image,
                command=["sh", "-c", command],
                working_dir="/sandbox",
                mem_limit="512m",
            )

            # Inject files via tar archive
            tar_data = _build_tar(files)
            client.api.put_archive(container.id, "/sandbox", tar_data)

            container.start()
            exit_result = container.wait(timeout=timeout)
            exit_code = exit_result.get("StatusCode", 1)

            raw_logs = container.logs(stdout=True, stderr=True)
            stdout = raw_logs[:MAX_OUTPUT_BYTES].decode("utf-8", errors="replace") if raw_logs else ""
            stderr = ""

        except docker_sdk.errors.ContainerError as e:
            exit_code = e.exit_status
            stdout = ""
            stderr = str(e)
        except Exception as e:
            exit_code = 1
            stdout = ""
            stderr = str(e)
        finally:
            if container:
                try:
                    container.remove(force=True)
                except Exception:
                    pass

        duration_ms = int((time.monotonic() - start) * 1000)
        return RunResult(
            job_id=job_id,
            exit_code=exit_code,
            stdout=stdout,
            stderr=stderr,
            success=exit_code == 0,
            duration_ms=duration_ms,
            command=command,
            image=image,
        )

    # Run the blocking Docker SDK calls in a thread pool
    loop = asyncio.get_event_loop()
    return await loop.run_in_executor(None, _run_sync)


async def run_python_tests(
    job_id: uuid.UUID,
    files: list[FileInput],
    test_command: str = "pip install -q -r requirements.txt 2>/dev/null; python -m pytest -v --tb=short 2>&1",
    timeout: int | None = None,
) -> RunResult:
    return await run_in_sandbox(
        job_id=job_id,
        files=files,
        command=test_command,
        image="python:3.12-slim",
        timeout=timeout,
    )
