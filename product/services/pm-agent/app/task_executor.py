"""PM Task Executor — routes tasks to the right handler and manages the full workflow:
analyze → generate document → create branch → write file → create PR.
"""

import json
import re
import uuid
from typing import Optional

from .llm import pm_chat
from .prompts import (
    PM_SYSTEM,
    WEBSITE_PRD_PROMPT,
    TASK_BREAKDOWN_PROMPT,
    SPRINT_PLANNING_PROMPT,
    PROJECT_PLANNING_PROMPT,
    BUDGET_PROMPT,
    REQUIREMENT_GATHERING_PROMPT,
)
from .tools.web_analyzer import analyze_website
from .tools.github_ops import GitHubOps


# ── Task type detection ───────────────────────────────────────────────────────

def detect_task_type(title: str, description: str) -> str:
    text = f"{title} {description}".lower()
    if any(w in text for w in ["prd", "product requirement", "analyze website", "analyse website",
                                "website analysis", "clone", "clone of", "deeply analyze"]):
        return "prd_document"
    if any(w in text for w in ["small tasks", "task list", "convert.*task", "split.*task",
                                "breakdown.*task", "task breakdown", "create.*tasks"]):
        return "task_breakdown"
    if any(w in text for w in ["sprint", "agile", "scrum", "iteration", "velocity"]):
        return "sprint_planning"
    if any(w in text for w in ["budget", "cost", "estimate cost", "pricing", "invoice"]):
        return "budget_tracking"
    if any(w in text for w in ["requirement", "gather", "stakeholder", "user story", "user stories"]):
        return "requirement_gathering"
    if any(w in text for w in ["planning", "roadmap", "milestone", "project plan"]):
        return "project_planning"
    return "general_pm_task"


def generate_branch_name(title: str, task_type: str) -> str:
    type_map = {
        "prd_document":          "docs/prd-document",
        "task_breakdown":        "docs/small-tasks-project",
        "sprint_planning":       "docs/sprint-plan",
        "project_planning":      "docs/project-plan",
        "budget_tracking":       "docs/budget-estimate",
        "requirement_gathering": "docs/requirements",
        "general_pm_task":       None,  # signals: use slug
    }
    if type_map.get(task_type):
        return type_map[task_type]
    slug = re.sub(r"[^\w\s-]", "", title.lower())
    slug = re.sub(r"[\s_]+", "-", slug).strip("-")[:50]
    return f"docs/{slug}"


def generate_doc_path(task_type: str) -> str:
    paths = {
        "prd_document":          "docs/PRD.md",
        "task_breakdown":        "docs/TASKS.md",
        "sprint_planning":       "docs/SPRINT_PLAN.md",
        "project_planning":      "docs/PROJECT_PLAN.md",
        "budget_tracking":       "docs/BUDGET.md",
        "requirement_gathering": "docs/REQUIREMENTS.md",
        "general_pm_task":       "docs/PM_NOTES.md",
    }
    return paths.get(task_type, "docs/PM_NOTES.md")


def extract_url(text: str) -> Optional[str]:
    match = re.search(r"https?://[^\s\"']+", text)
    if match:
        return match.group(0).rstrip(".,;)")
    # Also catch bare domain patterns like b2broker.com
    match = re.search(r"\b([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}\b", text, re.IGNORECASE)
    if match:
        return match.group(0)
    return None


# ── Document generators ───────────────────────────────────────────────────────

async def _generate_prd(title: str, description: str, context: dict) -> str:
    url = extract_url(description) or extract_url(json.dumps(context))
    website_analysis_text = "No URL provided — generating PRD from description only."
    if url:
        try:
            analysis = await analyze_website(url)
            website_analysis_text = json.dumps(analysis, indent=2)[:25000]
        except Exception as e:
            website_analysis_text = f"Website analysis failed: {e}. Proceeding with description."

    prompt = WEBSITE_PRD_PROMPT.format(
        website_url=url or "N/A",
        project_title=title,
        task_description=description,
        website_analysis=website_analysis_text,
    )
    doc = await pm_chat(
        [{"role": "system", "content": PM_SYSTEM}, {"role": "user", "content": prompt}],
        temperature=0.2,
        max_tokens=8192,
    )
    return doc.strip()


async def _generate_task_breakdown(title: str, description: str, context: dict) -> str:
    prompt = TASK_BREAKDOWN_PROMPT.format(
        project_title=title,
        task_description=description,
        context=json.dumps(context) if context else "No additional context.",
    )
    doc = await pm_chat(
        [{"role": "system", "content": PM_SYSTEM}, {"role": "user", "content": prompt}],
        temperature=0.2,
        max_tokens=8192,
    )
    return doc.strip()


async def _generate_sprint_plan(title: str, description: str, context: dict) -> str:
    prompt = SPRINT_PLANNING_PROMPT.format(
        project_title=title,
        task_description=description,
        context=json.dumps(context) if context else "No task backlog provided.",
    )
    return (await pm_chat(
        [{"role": "system", "content": PM_SYSTEM}, {"role": "user", "content": prompt}],
        temperature=0.3, max_tokens=6000,
    )).strip()


async def _generate_project_plan(title: str, description: str, context: dict) -> str:
    prompt = PROJECT_PLANNING_PROMPT.format(
        project_title=title,
        task_description=description,
        context=json.dumps(context) if context else "",
    )
    return (await pm_chat(
        [{"role": "system", "content": PM_SYSTEM}, {"role": "user", "content": prompt}],
        temperature=0.3, max_tokens=6000,
    )).strip()


async def _generate_budget(title: str, description: str, context: dict) -> str:
    prompt = BUDGET_PROMPT.format(
        project_title=title,
        task_description=description,
        context=json.dumps(context) if context else "",
    )
    return (await pm_chat(
        [{"role": "system", "content": PM_SYSTEM}, {"role": "user", "content": prompt}],
        temperature=0.2, max_tokens=4000,
    )).strip()


async def _generate_requirements(title: str, description: str, context: dict) -> str:
    prompt = REQUIREMENT_GATHERING_PROMPT.format(
        project_title=title,
        task_description=description,
        context=json.dumps(context) if context else "",
    )
    return (await pm_chat(
        [{"role": "system", "content": PM_SYSTEM}, {"role": "user", "content": prompt}],
        temperature=0.3, max_tokens=6000,
    )).strip()


async def _generate_general(title: str, description: str, context: dict) -> str:
    prompt = f"""As PM Petra, complete this project management task.

Task Title: {title}
Description: {description}
Context: {json.dumps(context) if context else 'None'}

Produce a clear, well-structured Markdown document that fully addresses this task."""
    return (await pm_chat(
        [{"role": "system", "content": PM_SYSTEM}, {"role": "user", "content": prompt}],
        temperature=0.3, max_tokens=6000,
    )).strip()


_GENERATORS = {
    "prd_document":          _generate_prd,
    "task_breakdown":        _generate_task_breakdown,
    "sprint_planning":       _generate_sprint_plan,
    "project_planning":      _generate_project_plan,
    "budget_tracking":       _generate_budget,
    "requirement_gathering": _generate_requirements,
    "general_pm_task":       _generate_general,
}


# ── Main executor ─────────────────────────────────────────────────────────────

async def execute_pm_task(
    org_id: str,
    project_id: uuid.UUID,
    task_id: Optional[uuid.UUID],
    title: str,
    description: str,
    github_repo: Optional[str],
    branch_name: Optional[str],
    context: dict,
) -> dict:
    task_type = detect_task_type(title, description)
    branch    = branch_name or generate_branch_name(title, task_type)
    doc_path  = generate_doc_path(task_type)

    # 1. Generate document
    generator = _GENERATORS.get(task_type, _generate_general)
    document  = await generator(title, description, context)

    # 2. GitHub workflow (branch → file → PR)
    pr_url    = None
    pr_number = None
    status    = "completed"

    gh = GitHubOps(org_id)
    repo = github_repo or await gh.get_default_repo()

    if repo:
        try:
            await gh.create_branch(repo, branch, from_branch="main")
        except Exception:
            pass  # branch may already exist

        try:
            await gh.write_file(
                repo_full_name=repo,
                path=doc_path,
                content=document,
                branch=branch,
                commit_message=f"docs: {title}",
            )
        except Exception as e:
            status = "partial"
            return {
                "task_id": task_id,
                "task_type": task_type,
                "status": status,
                "document": document,
                "branch_name": branch,
                "pr_url": None,
                "pr_number": None,
                "message": f"Document generated but file write failed: {e}",
            }

        try:
            pr_body = (
                f"## {title}\n\n"
                f"**Task type**: {task_type.replace('_', ' ').title()}\n\n"
                f"**Description**: {description[:500]}\n\n"
                f"---\n_Auto-generated by PM Agent (Petra)_"
            )
            pr = await gh.create_pr(
                repo_full_name=repo,
                title=f"docs: {title}",
                body=pr_body,
                head=branch,
                base="main",
            )
            pr_url    = pr.get("url") or pr.get("html_url")
            pr_number = pr.get("number")
        except Exception as e:
            status = "partial"
            return {
                "task_id": task_id,
                "task_type": task_type,
                "status": status,
                "document": document,
                "branch_name": branch,
                "pr_url": None,
                "pr_number": None,
                "message": f"Document committed to branch '{branch}' but PR creation failed: {e}",
            }
    else:
        status = "no_github"

    return {
        "task_id": task_id,
        "task_type": task_type,
        "status": status,
        "document": document,
        "branch_name": branch,
        "pr_url": pr_url,
        "pr_number": pr_number,
        "message": (
            f"PR #{pr_number} created: {pr_url}" if pr_url
            else "Document generated. Connect GitHub to auto-create PRs."
        ),
    }
