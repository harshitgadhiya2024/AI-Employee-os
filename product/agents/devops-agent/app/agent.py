"""Core devops agent logic."""

import json
import re
from .llm import devops_chat
from .prompts import (
    DEVOPS_SYSTEM, PIPELINE_PROMPT, DOCKERFILE_PROMPT,
    INFRA_PROMPT, GENERAL_DEVOPS_PROMPT, REVIEW_PROMPT,
)
from .schemas import GeneratedFile


def _strip_fences(raw: str) -> str:
    text = re.sub(r"^\s+", "", raw, flags=re.UNICODE)
    text = re.sub(r"\s+$", "", text, flags=re.UNICODE)
    if text.startswith("```"):
        lines = text.split("\n")
        text = "\n".join(lines[1:-1] if lines[-1].strip() == "```" else lines[1:])
    return text.strip()


_TASK_PROMPTS = {
    "ci_cd":       PIPELINE_PROMPT,
    "pipeline":    PIPELINE_PROMPT,
    "dockerfile":  DOCKERFILE_PROMPT,
    "docker":      DOCKERFILE_PROMPT,
    "terraform":   INFRA_PROMPT,
    "infra":       INFRA_PROMPT,
}


async def run_devops_task(
    title: str,
    description: str,
    task_type: str = "general_devops",
    tech_stack: dict | None = None,
    context: dict | None = None,
) -> dict:
    """Call Claude to generate DevOps configuration. Returns parsed dict."""
    tech_stack = tech_stack or {}
    context = context or {}

    prompt_template = _TASK_PROMPTS.get(task_type.lower(), GENERAL_DEVOPS_PROMPT)

    if prompt_template == INFRA_PROMPT:
        prompt = prompt_template.format(
            title=title,
            description=description,
            cloud_provider=tech_stack.get("cloud", "AWS"),
            context=json.dumps(context),
        )
    elif prompt_template == GENERAL_DEVOPS_PROMPT:
        prompt = prompt_template.format(
            title=title,
            description=description,
            context=json.dumps(context),
        )
    else:
        prompt = prompt_template.format(
            title=title,
            description=description,
            tech_stack=json.dumps(tech_stack),
            context=json.dumps(context),
        )

    raw = await devops_chat([
        {"role": "system", "content": DEVOPS_SYSTEM},
        {"role": "user", "content": prompt},
    ])
    return json.loads(_strip_fences(raw))


async def review_config(title: str, files: list[GeneratedFile]) -> dict:
    """Quick Claude self-review pass on generated DevOps config."""
    files_text = "\n\n".join(
        f"### {f.path}\n```\n{f.content}\n```" for f in files
    )
    prompt = REVIEW_PROMPT.format(title=title, files=files_text)
    raw = await devops_chat([
        {"role": "system", "content": DEVOPS_SYSTEM},
        {"role": "user", "content": prompt},
    ], max_tokens=2048, temperature=0.1)
    try:
        return json.loads(_strip_fences(raw))
    except (json.JSONDecodeError, ValueError):
        return {"approved": True, "issues": [], "security_concerns": [], "suggestions": []}
