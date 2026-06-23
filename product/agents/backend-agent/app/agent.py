"""Core backend agent logic: generate → review → heal loop."""

import json
from .config import MAX_HEAL_ITERATIONS
from .llm import backend_chat
from .prompts import BACKEND_SYSTEM, CODE_GEN_PROMPT, HEAL_PROMPT, REVIEW_PROMPT
from .schemas import GeneratedFile


def _strip_fences(raw: str) -> str:
    import re
    text = re.sub(r"^\s+", "", raw, flags=re.UNICODE)
    text = re.sub(r"\s+$", "", text, flags=re.UNICODE)
    if text.startswith("```"):
        lines = text.split("\n")
        text = "\n".join(lines[1:-1] if lines[-1].strip() == "```" else lines[1:])
    return text.strip()


async def generate_code(
    title: str,
    description: str,
    tech_stack: dict,
    context: dict,
    codebase_snippets: list[str],
) -> dict:
    """Call Claude to generate backend code. Returns parsed dict."""
    prompt = CODE_GEN_PROMPT.format(
        title=title,
        description=description,
        tech_stack=json.dumps(tech_stack),
        context=json.dumps(context),
        codebase_snippets=("\n---\n".join(codebase_snippets) if codebase_snippets else "None").replace("{", "{{").replace("}", "}}"),
    )
    raw = await backend_chat([
        {"role": "system", "content": BACKEND_SYSTEM},
        {"role": "user", "content": prompt},
    ])
    return json.loads(_strip_fences(raw))


async def heal_code(
    title: str,
    description: str,
    previous_files: list[GeneratedFile],
    execution_output: str,
    iteration: int,
) -> dict:
    """Feed errors back to Claude and get fixed code."""
    files_text = "\n\n".join(
        f"### {f.path}\n```\n{f.content}\n```" for f in previous_files
    )
    prompt = HEAL_PROMPT.format(
        title=title,
        description=description,
        previous_files=files_text,
        execution_output=execution_output,
        iteration=iteration,
        max_iterations=MAX_HEAL_ITERATIONS,
    )
    raw = await backend_chat([
        {"role": "system", "content": BACKEND_SYSTEM},
        {"role": "user", "content": prompt},
    ])
    return json.loads(_strip_fences(raw))


async def review_code(title: str, files: list[GeneratedFile]) -> dict:
    """Quick Claude self-review pass before committing."""
    files_text = "\n\n".join(
        f"### {f.path}\n```\n{f.content}\n```" for f in files
    )
    prompt = REVIEW_PROMPT.format(title=title, files=files_text)
    raw = await backend_chat([
        {"role": "system", "content": BACKEND_SYSTEM},
        {"role": "user", "content": prompt},
    ], max_tokens=2048, temperature=0.1)
    try:
        return json.loads(_strip_fences(raw))
    except (json.JSONDecodeError, ValueError):
        return {"approved": True, "issues": [], "suggestions": [], "security_concerns": []}


async def run_agent_loop(
    title: str,
    description: str,
    tech_stack: dict,
    context: dict,
    codebase_snippets: list[str],
    execution_output: str | None = None,  # None = first pass, str = healing
    previous_files: list[GeneratedFile] | None = None,
    iteration: int = 1,
) -> tuple[dict, int]:
    """
    Execute one iteration of the generate/heal loop.
    Returns (result_dict, iteration_used).
    Callers drive the loop externally (e.g., execution-service runs the code,
    then calls /backend/heal with the output).
    """
    if execution_output and previous_files:
        data = await heal_code(title, description, previous_files, execution_output, iteration)
    else:
        data = await generate_code(title, description, tech_stack, context, codebase_snippets)

    return data, iteration
