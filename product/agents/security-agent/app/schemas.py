import uuid
from typing import Any, Optional
from pydantic import BaseModel


class CodeFile(BaseModel):
    path: str
    content: str


class SecurityFinding(BaseModel):
    severity: str
    file: str = ""
    line: int = 0
    description: str
    remediation: str
    # Secret scan specific
    type: Optional[str] = None
    snippet: Optional[str] = None
    # SAST specific
    rule_id: Optional[str] = None
    code_snippet: Optional[str] = None
    # Dep audit specific
    package: Optional[str] = None
    version: Optional[str] = None
    cve: Optional[str] = None
    fix_version: Optional[str] = None


class SecurityScanResponse(BaseModel):
    findings: list[SecurityFinding]
    summary: str
    risk_score: int
    passed: bool


# Secret scan
class SecretScanRequest(BaseModel):
    task_id: Optional[uuid.UUID] = None
    files: list[CodeFile]


# SAST
class SASTRequest(BaseModel):
    task_id: Optional[uuid.UUID] = None
    files: list[CodeFile]
    tech_stack: dict[str, Any] = {}


class SASTResponse(SecurityScanResponse):
    owasp_categories: list[str] = []


# Dependency audit
class DepAuditRequest(BaseModel):
    task_id: Optional[uuid.UUID] = None
    dependencies: str   # raw requirements.txt or package.json content
    package_manager: str = "pip"


class DepAuditResponse(SecurityScanResponse):
    total_packages: int = 0
    vulnerable_count: int = 0


# Pentest threat model
class PentestRequest(BaseModel):
    task_id: Optional[uuid.UUID] = None
    service_name: str
    description: str
    endpoints: list[dict[str, Any]] = []
    tech_stack: dict[str, Any] = {}


class ThreatFinding(BaseModel):
    threat_id: str
    category: str
    severity: str
    description: str
    attack_vector: str
    mitigation: str


class PentestResponse(BaseModel):
    threats: list[ThreatFinding]
    attack_surface: list[str]
    risk_score: int
    summary: str
    recommendations: list[str]
