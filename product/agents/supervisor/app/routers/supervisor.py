"""Supervisor Agent endpoints — orchestration and agent coordination."""

import asyncio
import json
import re
from typing import Any

import httpx
from fastapi import APIRouter, HTTPException

from ..config import AGENT_URLS
from ..llm import supervisor_chat
from ..prompts import SUPERVISOR_SYSTEM, PLAN_PROMPT, SUMMARY_PROMPT
from ..schemas import (
    OrchestrateRequest, OrchestrateResponse, DelegateRequest, DelegateResponse,
    OrchestrationPlan, OrchestrationStep, StepResult, AgentHealth,
)

router = APIRouter(prefix="/supervisor", tags=["supervisor"])

# Map agent+action → endpoint path
_ACTION_MAP: dict[str, dict[str, str]] = {
    "pm":       {"breakdown": "/pm/breakdown-and-create"},
    "backend":  {"execute": "/backend/execute", "review": "/backend/review", "heal": "/backend/heal"},
    "frontend": {"component": "/frontend/component", "page": "/frontend/page",
                 "refactor": "/frontend/refactor", "review": "/frontend/review"},
    "qa":       {"unit-tests": "/qa/unit-tests", "integration-tests": "/qa/integration-tests",
                 "e2e-tests": "/qa/e2e-tests", "bug-report": "/qa/bug-report"},
    "security": {"sast": "/security/sast", "secret-scan": "/security/secret-scan",
                 "dep-audit": "/security/dep-audit", "pentest": "/security/pentest"},
    "reviewer": {"pr-review": "/reviewer/pr-review", "inline-comments": "/reviewer/inline-comments",
                 "summary": "/reviewer/summary", "approve": "/reviewer/approve"},
}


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


async def _call_agent(agent: str, path: str, payload: dict[str, Any]) -> tuple[int, Any]:
    base = AGENT_URLS.get(agent, "")
    if not base:
        return 400, {"error": f"unknown agent: {agent}"}
    url = base + path
    try:
        async with httpx.AsyncClient(timeout=120) as client:
            r = await client.post(url, json=payload)
            return r.status_code, r.json()
    except Exception as exc:
        return 502, {"error": str(exc)}


async def _health_check(name: str, url: str) -> AgentHealth:
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            r = await client.get(f"{url}/health")
            data = r.json()
            return AgentHealth(name=name, url=url, status="up", model=data.get("model"))
    except Exception:
        return AgentHealth(name=name, url=url, status="down")


@router.get("/agents", response_model=list[AgentHealth])
async def list_agents():
    """Health check all registered agents."""
    checks = [_health_check(name, url) for name, url in AGENT_URLS.items()]
    return await asyncio.gather(*checks)


@router.post("/delegate", response_model=DelegateResponse)
async def delegate(body: DelegateRequest):
    """Delegate a single call to a specific agent."""
    status_code, result = await _call_agent(body.agent, body.endpoint, body.payload)
    if status_code >= 500:
        raise HTTPException(502, f"Agent {body.agent} returned {status_code}: {result}")
    return DelegateResponse(
        task_id=body.task_id,
        agent=body.agent,
        endpoint=body.endpoint,
        status_code=status_code,
        result=result,
    )


@router.post("/orchestrate", response_model=OrchestrateResponse)
async def orchestrate(body: OrchestrateRequest):
    """Plan and execute a multi-agent workflow for a given task."""
    # Step 1: Ask Claude to create the execution plan
    plan_prompt = _build_prompt(
        PLAN_PROMPT,
        title=body.title,
        description=body.description,
        tech_stack=json.dumps(body.tech_stack),
        requirements="\n".join(f"- {r}" for r in body.requirements) if body.requirements else "none",
        scope=", ".join(body.scope),
    )
    raw_plan = await supervisor_chat([
        {"role": "system", "content": SUPERVISOR_SYSTEM},
        {"role": "user", "content": plan_prompt},
    ])
    try:
        plan_data = _parse(raw_plan)
    except (json.JSONDecodeError, ValueError) as e:
        raise HTTPException(502, f"LLM returned invalid plan JSON: {e}\nRaw: {raw_plan[:300]}")

    steps = [OrchestrationStep(**s) for s in plan_data.get("steps", [])]
    plan = OrchestrationPlan(steps=steps, rationale=plan_data.get("rationale", ""))

    # Step 2: Execute steps in dependency order
    results: list[StepResult] = []
    completed: set[int] = set()
    failed: set[int] = set()

    while len(results) < len(steps):
        # Find steps ready to run (all dependencies satisfied)
        ready = [
            i for i, step in enumerate(steps)
            if i not in {r.step_index for r in results}
            and all(d in completed for d in step.depends_on)
            and not any(d in failed for d in step.depends_on)
        ]
        if not ready:
            # Remaining steps blocked by failed deps — mark as skipped
            done_indices = {r.step_index for r in results}
            for i, step in enumerate(steps):
                if i not in done_indices:
                    results.append(StepResult(
                        step_index=i, agent=step.agent, action=step.action,
                        status="skipped", error="dependency failed",
                    ))
            break

        # Run ready steps concurrently
        async def run_step(idx: int, step: OrchestrationStep) -> StepResult:
            path = _ACTION_MAP.get(step.agent, {}).get(step.action)
            if not path:
                return StepResult(
                    step_index=idx, agent=step.agent, action=step.action,
                    status="failed", error=f"no endpoint mapping for {step.agent}/{step.action}",
                )
            payload: dict[str, Any] = {"task_id": str(body.task_id) if body.task_id else None}
            # Inject context from prior results into payload
            prior_outputs = {r.step_index: r.result for r in results if r.status == "success"}
            payload["_prior_results"] = prior_outputs
            status_code, result = await _call_agent(step.agent, path, payload)
            status = "success" if status_code < 400 else "failed"
            error = result.get("detail") if status == "failed" else None
            return StepResult(
                step_index=idx, agent=step.agent, action=step.action,
                status=status, result=result if status == "success" else None, error=error,
            )

        batch = await asyncio.gather(*[run_step(i, steps[i]) for i in ready])
        for sr in batch:
            results.append(sr)
            if sr.status == "success":
                completed.add(sr.step_index)
            else:
                failed.add(sr.step_index)

    # Step 3: Ask Claude to summarize results
    summary_prompt = _build_prompt(
        SUMMARY_PROMPT,
        title=body.title,
        steps=json.dumps([{"agent": s.agent, "action": s.action} for s in steps]),
        results=json.dumps([{"step": r.step_index, "status": r.status, "error": r.error} for r in results]),
    )
    summary = await supervisor_chat([
        {"role": "system", "content": SUPERVISOR_SYSTEM},
        {"role": "user", "content": summary_prompt},
    ])

    success_count = sum(1 for r in results if r.status == "success")
    overall = "success" if success_count == len(steps) else ("failed" if success_count == 0 else "partial")

    return OrchestrateResponse(
        task_id=body.task_id,
        plan=plan,
        results=results,
        overall_status=overall,
        summary=summary.strip(),
    )
