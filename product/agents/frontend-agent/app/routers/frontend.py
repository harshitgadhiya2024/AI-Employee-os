"""Frontend Agent endpoints — component generation, page creation, refactoring."""

import json
import re

from fastapi import APIRouter, HTTPException

from ..llm import frontend_chat
from ..prompts import FRONTEND_SYSTEM, COMPONENT_PROMPT, PAGE_PROMPT, REFACTOR_PROMPT, REVIEW_PROMPT
from ..schemas import (
    ComponentRequest, PageRequest, RefactorRequest, ReviewRequest,
    UIGenerationResponse, UIFile,
)

router = APIRouter(prefix="/frontend", tags=["frontend-agent"])


def _strip(raw: str) -> str:
    text = re.sub(r"^\s+", "", raw, flags=re.UNICODE)
    text = re.sub(r"\s+$", "", text, flags=re.UNICODE)
    if text.startswith("```"):
        lines = text.split("\n")
        text = "\n".join(lines[1:-1] if lines[-1].strip() == "```" else lines[1:])
    return text.strip()


def _parse(raw: str) -> dict:
    return json.loads(_strip(raw))


def _build_prompt(template: str, **kwargs) -> str:
    result = template
    for key, value in kwargs.items():
        result = result.replace(f"<{key}>", str(value))
    return result


def _files_text(files: list[UIFile]) -> str:
    return "\n\n".join(f"### {f.path}\n```tsx\n{f.content}\n```" for f in files)


def _normalize_file(f: dict) -> dict:
    if "path" not in f and "filename" in f:
        f = {**f, "path": f["filename"]}
    return {**f, "description": f.get("description", "")}


def _to_response(data: dict, task_id=None) -> UIGenerationResponse:
    raw_files = data.get("files") or []
    return UIGenerationResponse(
        task_id=task_id,
        files=[UIFile(**_normalize_file(f)) for f in raw_files],
        dependencies=data.get("dependencies", []),
        usage_example=data.get("usage_example"),
        api_calls=data.get("api_calls", []),
        notes=data.get("notes", data.get("changes_summary", "")),
    )


@router.post("/component", response_model=UIGenerationResponse)
async def generate_component(body: ComponentRequest):
    """Generate a React/TypeScript component."""
    prompt = _build_prompt(
        COMPONENT_PROMPT,
        name=body.name,
        description=body.description,
        props=json.dumps(body.props, indent=2),
        tech_stack=json.dumps(body.tech_stack),
        design_system=body.design_system,
        context=json.dumps(body.context),
    )
    raw = await frontend_chat([
        {"role": "system", "content": FRONTEND_SYSTEM},
        {"role": "user", "content": prompt},
    ])
    try:
        data = _parse(raw)
    except (json.JSONDecodeError, ValueError) as e:
        raise HTTPException(502, f"LLM returned invalid JSON: {e}\nRaw: {raw[:300]}")
    return _to_response(data, body.task_id)


@router.post("/page", response_model=UIGenerationResponse)
async def generate_page(body: PageRequest):
    """Generate a Next.js page."""
    prompt = _build_prompt(
        PAGE_PROMPT,
        title=body.title,
        route=body.route,
        description=body.description,
        components=json.dumps(body.components),
        tech_stack=json.dumps(body.tech_stack),
        context=json.dumps(body.context),
    )
    raw = await frontend_chat([
        {"role": "system", "content": FRONTEND_SYSTEM},
        {"role": "user", "content": prompt},
    ])
    try:
        data = _parse(raw)
    except (json.JSONDecodeError, ValueError) as e:
        raise HTTPException(502, f"LLM returned invalid JSON: {e}")
    return _to_response(data, body.task_id)


@router.post("/refactor", response_model=UIGenerationResponse)
async def refactor_code(body: RefactorRequest):
    """Refactor existing frontend code."""
    prompt = _build_prompt(
        REFACTOR_PROMPT,
        files=_files_text(body.files),
        goals="\n".join(f"- {g}" for g in body.goals),
    )
    raw = await frontend_chat([
        {"role": "system", "content": FRONTEND_SYSTEM},
        {"role": "user", "content": prompt},
    ])
    try:
        data = _parse(raw)
    except (json.JSONDecodeError, ValueError) as e:
        raise HTTPException(502, f"LLM returned invalid JSON: {e}")
    return _to_response(data, body.task_id)


@router.post("/review", response_model=dict)
async def review_code(body: ReviewRequest):
    """Review frontend code for quality and accessibility."""
    prompt = _build_prompt(REVIEW_PROMPT, files=_files_text(body.files))
    raw = await frontend_chat([
        {"role": "system", "content": FRONTEND_SYSTEM},
        {"role": "user", "content": prompt},
    ])
    try:
        return _parse(raw)
    except (json.JSONDecodeError, ValueError) as e:
        raise HTTPException(502, f"LLM returned invalid JSON: {e}")
