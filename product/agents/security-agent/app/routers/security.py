"""Security Agent endpoints — secret scan, SAST, dep audit, pentest."""

import json
import re

from fastapi import APIRouter, HTTPException

from ..llm import security_chat
from ..prompts import SECURITY_SYSTEM, SECRET_SCAN_PROMPT, SAST_PROMPT, DEP_AUDIT_PROMPT, PENTEST_PROMPT
from ..schemas import (
    SecretScanRequest, SASTRequest, DepAuditRequest, PentestRequest,
    SecurityScanResponse, SASTResponse, DepAuditResponse, PentestResponse,
    SecurityFinding, ThreatFinding,
)

router = APIRouter(prefix="/security", tags=["security-agent"])


def _strip(raw: str) -> str:
    text = re.sub(r"^\s+", "", raw, flags=re.UNICODE)
    text = re.sub(r"\s+$", "", text, flags=re.UNICODE)
    if text.startswith("```"):
        lines = text.split("\n")
        text = "\n".join(lines[1:-1] if lines[-1].strip() == "```" else lines[1:])
    return text.strip()


def _parse(raw: str) -> dict:
    return json.loads(_strip(raw))


def _files_text(files) -> str:
    return "\n\n".join(f"### {f.path}\n```\n{f.content}\n```" for f in files)


def _build_prompt(template: str, **kwargs) -> str:
    """Safe prompt builder — uses explicit replace() so code content braces never conflict."""
    result = template
    for key, value in kwargs.items():
        result = result.replace(f"<{key}>", str(value))
    return result


@router.post("/secret-scan", response_model=SecurityScanResponse)
async def secret_scan(body: SecretScanRequest):
    """Scan code for exposed secrets, API keys, credentials."""
    prompt = _build_prompt(SECRET_SCAN_PROMPT, files=_files_text(body.files))
    raw = await security_chat([
        {"role": "system", "content": SECURITY_SYSTEM},
        {"role": "user", "content": prompt},
    ])
    try:
        data = _parse(raw)
    except (json.JSONDecodeError, ValueError) as e:
        raise HTTPException(502, f"LLM returned invalid JSON: {e}")

    return SecurityScanResponse(
        findings=[SecurityFinding(**f) for f in data.get("findings", [])],
        summary=data.get("summary", ""),
        risk_score=int(data.get("risk_score", 0)),
        passed=bool(data.get("passed", True)),
    )


@router.post("/sast", response_model=SASTResponse)
async def static_analysis(body: SASTRequest):
    """Static Application Security Testing — find code-level vulnerabilities."""
    prompt = _build_prompt(SAST_PROMPT,
        files=_files_text(body.files),
        tech_stack=json.dumps(body.tech_stack),
    )
    raw = await security_chat([
        {"role": "system", "content": SECURITY_SYSTEM},
        {"role": "user", "content": prompt},
    ])
    try:
        data = _parse(raw)
    except (json.JSONDecodeError, ValueError) as e:
        raise HTTPException(502, f"LLM returned invalid JSON: {e}")

    return SASTResponse(
        findings=[SecurityFinding(**f) for f in data.get("findings", [])],
        summary=data.get("summary", ""),
        risk_score=int(data.get("risk_score", 0)),
        passed=bool(data.get("passed", True)),
        owasp_categories=data.get("owasp_categories", []),
    )


@router.post("/dep-audit", response_model=DepAuditResponse)
async def dependency_audit(body: DepAuditRequest):
    """Audit dependencies for known CVEs and vulnerabilities."""
    prompt = _build_prompt(DEP_AUDIT_PROMPT,
        dependencies=body.dependencies,
        package_manager=body.package_manager,
    )
    raw = await security_chat([
        {"role": "system", "content": SECURITY_SYSTEM},
        {"role": "user", "content": prompt},
    ])
    try:
        data = _parse(raw)
    except (json.JSONDecodeError, ValueError) as e:
        raise HTTPException(502, f"LLM returned invalid JSON: {e}")

    return DepAuditResponse(
        findings=[SecurityFinding(**f) for f in data.get("findings", [])],
        summary=data.get("summary", ""),
        risk_score=int(data.get("risk_score", 0)),
        passed=bool(data.get("passed", True)),
        total_packages=int(data.get("total_packages", 0)),
        vulnerable_count=int(data.get("vulnerable_count", 0)),
    )


@router.post("/pentest", response_model=PentestResponse)
async def threat_model(body: PentestRequest):
    """Generate threat model and penetration testing analysis."""
    prompt = _build_prompt(PENTEST_PROMPT,
        service_name=body.service_name,
        endpoints=json.dumps(body.endpoints, indent=2),
        tech_stack=json.dumps(body.tech_stack),
        description=body.description,
    )
    raw = await security_chat([
        {"role": "system", "content": SECURITY_SYSTEM},
        {"role": "user", "content": prompt},
    ])
    try:
        data = _parse(raw)
    except (json.JSONDecodeError, ValueError) as e:
        raise HTTPException(502, f"LLM returned invalid JSON: {e}")

    return PentestResponse(
        threats=[ThreatFinding(**t) for t in data.get("threats", [])],
        attack_surface=data.get("attack_surface", []),
        risk_score=int(data.get("risk_score", 0)),
        summary=data.get("summary", ""),
        recommendations=data.get("recommendations", []),
    )
