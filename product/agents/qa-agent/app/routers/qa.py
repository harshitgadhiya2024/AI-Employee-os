"""QA Agent endpoints — test generation and bug reporting."""

import json
import uuid

import httpx
from fastapi import APIRouter, Header, HTTPException

from ..config import EXECUTION_SERVICE_URL
from ..llm import qa_chat
from ..prompts import QA_SYSTEM, UNIT_TEST_PROMPT, INTEGRATION_TEST_PROMPT, E2E_TEST_PROMPT, BUG_REPORT_PROMPT
from ..schemas import (
    UnitTestRequest, IntegrationTestRequest, E2ETestRequest,
    TestGenerationResponse, TestFile,
    BugReportRequest, BugReportResponse, BugReport,
)

router = APIRouter(prefix="/qa", tags=["qa-agent"])


def _strip_fences(raw: str) -> str:
    import re
    # Strip all Unicode whitespace (including non-breaking spaces U+00A0)
    text = re.sub(r"^\s+", "", raw, flags=re.UNICODE)
    text = re.sub(r"\s+$", "", text, flags=re.UNICODE)
    if text.startswith("```"):
        lines = text.split("\n")
        text = "\n".join(lines[1:-1] if lines[-1].strip() == "```" else lines[1:])
    return text.strip()


def _parse(raw: str) -> dict:
    return json.loads(_strip_fences(raw))


def _normalize_file(f: dict) -> dict:
    """Normalize LLM file object — Claude sometimes returns 'filename' instead of 'path'."""
    if "path" not in f and "filename" in f:
        f = {**f, "path": f["filename"]}
    if "description" not in f:
        f = {**f, "description": ""}
    return f


def _extract_test_files(data: dict) -> list:
    """Handle LLM returning 'files' or 'test_files'."""
    return data.get("test_files") or data.get("files") or []


def _to_response(data: dict, task_id=None, execution_result=None) -> TestGenerationResponse:
    return TestGenerationResponse(
        task_id=task_id,
        test_files=[TestFile(**_normalize_file(f)) for f in _extract_test_files(data)],
        requirements=data.get("requirements", []),
        run_command=data.get("run_command", ""),
        coverage_areas=data.get("coverage_areas", []),
        notes=data.get("notes", ""),
        execution_result=execution_result,
    )


async def _run_tests_in_sandbox(
    source_files: list,
    test_files: list[TestFile],
    requirements: list[str],
    run_command: str,
) -> dict:
    """Send files to execution-service and run the test suite."""
    all_files = [{"path": f.path, "content": f.content} for f in source_files] + \
                [{"path": f.path, "content": f.content} for f in test_files]
    if requirements:
        all_files.append({"path": "requirements.txt", "content": "\n".join(requirements) + "\n"})

    async with httpx.AsyncClient(timeout=120) as client:
        try:
            resp = await client.post(
                f"{EXECUTION_SERVICE_URL}/execute/test",
                json={"files": all_files, "command": run_command},
            )
            return resp.json() if resp.status_code == 200 else {"error": resp.text[:500]}
        except Exception as e:
            return {"error": str(e)}


@router.post("/unit-tests", response_model=TestGenerationResponse)
async def generate_unit_tests(body: UnitTestRequest):
    """Generate unit tests for provided source files."""
    source_text = "\n\n".join(f"### {f.path}\n```\n{f.content}\n```" for f in body.source_files)
    source_text = source_text.replace("{", "{{").replace("}", "}}")
    prompt = UNIT_TEST_PROMPT.format(
        title=body.title,
        description=body.description,
        source_files=source_text,
        tech_stack=json.dumps(body.tech_stack),
        context=json.dumps(body.context),
    )
    raw = await qa_chat([{"role": "system", "content": QA_SYSTEM}, {"role": "user", "content": prompt}])
    try:
        data = _parse(raw)
    except (json.JSONDecodeError, ValueError) as e:
        raise HTTPException(502, f"LLM returned invalid JSON: {e}\nRaw: {raw[:300]}")

    execution_result = None
    if body.run_in_sandbox:
        test_files = [TestFile(**f) for f in data.get("test_files", [])]
        execution_result = await _run_tests_in_sandbox(
            body.source_files, test_files,
            data.get("requirements", []), data.get("run_command", ""),
        )

    return _to_response(data, body.task_id, execution_result)


@router.post("/integration-tests", response_model=TestGenerationResponse)
async def generate_integration_tests(body: IntegrationTestRequest):
    """Generate integration tests for an API service."""
    prompt = INTEGRATION_TEST_PROMPT.format(
        title=body.title,
        endpoints=json.dumps(body.endpoints, indent=2),
        description=body.description,
        tech_stack=json.dumps(body.tech_stack),
        base_url=body.base_url,
    )
    raw = await qa_chat([{"role": "system", "content": QA_SYSTEM}, {"role": "user", "content": prompt}])
    try:
        data = _parse(raw)
    except (json.JSONDecodeError, ValueError) as e:
        raise HTTPException(502, f"LLM returned invalid JSON: {e}")
    return _to_response(data, body.task_id)


@router.post("/e2e-tests", response_model=TestGenerationResponse)
async def generate_e2e_tests(body: E2ETestRequest):
    """Generate end-to-end tests for a user flow."""
    prompt = E2E_TEST_PROMPT.format(
        title=body.title,
        steps=json.dumps(body.steps),
        outcomes=json.dumps(body.outcomes),
        base_url=body.base_url,
    )
    raw = await qa_chat([{"role": "system", "content": QA_SYSTEM}, {"role": "user", "content": prompt}])
    try:
        data = _parse(raw)
    except (json.JSONDecodeError, ValueError) as e:
        raise HTTPException(502, f"LLM returned invalid JSON: {e}")
    return _to_response(data, body.task_id)


@router.post("/bug-report", response_model=BugReportResponse)
async def generate_bug_report(body: BugReportRequest):
    """Analyze test failures and generate structured bug reports."""
    prompt = BUG_REPORT_PROMPT.format(
        failed_tests="\n".join(body.failed_tests),
        error_output=body.error_output,
        source_code=body.source_code,
    )
    raw = await qa_chat([{"role": "system", "content": QA_SYSTEM}, {"role": "user", "content": prompt}])
    try:
        data = _parse(raw)
    except (json.JSONDecodeError, ValueError) as e:
        raise HTTPException(502, f"LLM returned invalid JSON: {e}")

    return BugReportResponse(
        bugs=[BugReport(**b) for b in data.get("bugs", [])],
        summary=data.get("summary", ""),
        priority_fix=data.get("priority_fix", ""),
    )
