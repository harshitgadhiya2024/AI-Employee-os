"""Code Reviewer Agent endpoints — PR review, inline comments, summaries."""

import json
import re

from fastapi import APIRouter, HTTPException

from ..llm import reviewer_chat
from ..prompts import REVIEWER_SYSTEM, PR_REVIEW_PROMPT, INLINE_COMMENTS_PROMPT, SUMMARY_PROMPT, APPROVAL_PROMPT
from ..schemas import (
    PRReviewRequest, PRReviewResponse, InlineCommentsRequest, InlineCommentsResponse,
    SummaryRequest, SummaryResponse, ApprovalRequest, ApprovalResponse,
    InlineComment,
)

router = APIRouter(prefix="/reviewer", tags=["reviewer-agent"])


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


def _diffs_text(diffs) -> str:
    parts = []
    for d in diffs:
        parts.append(f"### {d.path}\n{d.description}\n```diff\n{d.diff}\n```")
    return "\n\n".join(parts)


def _files_text(files) -> str:
    parts = []
    for f in files:
        ext = f.path.rsplit(".", 1)[-1] if "." in f.path else ""
        parts.append(f"### {f.path}\n```{ext}\n{f.content}\n```")
    return "\n\n".join(parts)


@router.post("/pr-review", response_model=PRReviewResponse)
async def pr_review(body: PRReviewRequest):
    """Full PR review with scoring, blocking issues, and inline comments."""
    prompt = _build_prompt(
        PR_REVIEW_PROMPT,
        pr_title=body.pr_title,
        pr_description=body.pr_description,
        tech_stack=json.dumps(body.tech_stack),
        checklist="\n".join(f"- {c}" for c in body.checklist) if body.checklist else "standard review",
        diffs=_diffs_text(body.diffs),
    )
    raw = await reviewer_chat([
        {"role": "system", "content": REVIEWER_SYSTEM},
        {"role": "user", "content": prompt},
    ])
    try:
        data = _parse(raw)
    except (json.JSONDecodeError, ValueError) as e:
        raise HTTPException(502, f"LLM returned invalid JSON: {e}\nRaw: {raw[:300]}")

    inline = [InlineComment(**c) for c in data.get("inline_comments", [])]
    return PRReviewResponse(
        task_id=body.task_id,
        approved=data.get("approved", False),
        summary=data.get("summary", ""),
        score=int(data.get("score", 0)),
        blocking_issues=data.get("blocking_issues", []),
        warnings=data.get("warnings", []),
        suggestions=data.get("suggestions", []),
        inline_comments=inline,
    )


@router.post("/inline-comments", response_model=InlineCommentsResponse)
async def inline_comments(body: InlineCommentsRequest):
    """Add inline review comments to specific files."""
    prompt = _build_prompt(
        INLINE_COMMENTS_PROMPT,
        focus=", ".join(body.focus) if body.focus else "general quality",
        files=_files_text(body.files),
    )
    raw = await reviewer_chat([
        {"role": "system", "content": REVIEWER_SYSTEM},
        {"role": "user", "content": prompt},
    ])
    try:
        data = _parse(raw)
    except (json.JSONDecodeError, ValueError) as e:
        raise HTTPException(502, f"LLM returned invalid JSON: {e}")

    comments = [InlineComment(**c) for c in data.get("comments", [])]
    return InlineCommentsResponse(
        task_id=body.task_id,
        comments=comments,
        summary=data.get("summary", ""),
    )


@router.post("/summary", response_model=SummaryResponse)
async def summarize_changes(body: SummaryRequest):
    """Generate a plain-English summary of PR changes and risk assessment."""
    prompt = _build_prompt(
        SUMMARY_PROMPT,
        pr_title=body.pr_title,
        diffs=_diffs_text(body.diffs),
    )
    raw = await reviewer_chat([
        {"role": "system", "content": REVIEWER_SYSTEM},
        {"role": "user", "content": prompt},
    ])
    try:
        data = _parse(raw)
    except (json.JSONDecodeError, ValueError) as e:
        raise HTTPException(502, f"LLM returned invalid JSON: {e}")

    return SummaryResponse(
        task_id=body.task_id,
        summary=data.get("summary", ""),
        changed_areas=data.get("changed_areas", []),
        risk_level=data.get("risk_level", "medium"),
    )


@router.post("/approve", response_model=ApprovalResponse)
async def approve_pr(body: ApprovalRequest):
    """Check if PR meets acceptance requirements and return approve/reject decision."""
    prompt = _build_prompt(
        APPROVAL_PROMPT,
        pr_title=body.pr_title,
        requirements="\n".join(f"- {r}" for r in body.requirements) if body.requirements else "general quality standards",
        files=_files_text(body.files),
    )
    raw = await reviewer_chat([
        {"role": "system", "content": REVIEWER_SYSTEM},
        {"role": "user", "content": prompt},
    ])
    try:
        data = _parse(raw)
    except (json.JSONDecodeError, ValueError) as e:
        raise HTTPException(502, f"LLM returned invalid JSON: {e}")

    return ApprovalResponse(
        task_id=body.task_id,
        approved=data.get("approved", False),
        reason=data.get("reason", ""),
        missing_requirements=data.get("missing_requirements", []),
    )
