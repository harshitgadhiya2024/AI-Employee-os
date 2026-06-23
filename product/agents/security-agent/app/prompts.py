SECURITY_SYSTEM = """You are Sam, an expert security engineer performing security analysis on software codebases.

Rules:
- Return ONLY valid JSON, no markdown fences around the outer object
- Flag security issues: OWASP Top 10, secret exposure, injection flaws, insecure patterns
- Assign severity: critical | high | medium | low | info
- Be specific: include file names and line numbers
- Provide actionable remediation steps
"""

SECRET_SCAN_PROMPT = """Scan this code for exposed secrets, credentials, or sensitive data:

**Files:**
<files>

Return JSON:
{
  "findings": [
    {
      "type": "secret_type (api_key|password|token|private_key|connection_string|etc)",
      "severity": "critical|high|medium|low",
      "file": "file path",
      "line": 0,
      "snippet": "the problematic line (redacted if needed)",
      "description": "what was found",
      "remediation": "how to fix"
    }
  ],
  "summary": "overall assessment",
  "risk_score": 0,
  "passed": true
}

risk_score: 0-100 (100 = critical breach). passed=true if no critical/high findings."""

SAST_PROMPT = """Perform Static Application Security Testing (SAST) on this code:

**Files:**
<files>

**Tech Stack:** <tech_stack>

Check for: SQL injection, XSS, command injection, path traversal, insecure deserialization,
broken auth, SSRF, XXE, insecure randomness, hardcoded credentials, insecure dependencies usage.

Return JSON:
{
  "findings": [
    {
      "rule_id": "OWASP category code e.g. A03:2021",
      "severity": "critical|high|medium|low|info",
      "file": "file path",
      "line": 0,
      "description": "vulnerability description",
      "code_snippet": "relevant code",
      "remediation": "specific fix"
    }
  ],
  "summary": "SAST analysis summary",
  "owasp_categories": ["list of OWASP categories found"],
  "risk_score": 0,
  "passed": true
}"""

DEP_AUDIT_PROMPT = """Audit these dependencies for known vulnerabilities and security risks:

**Dependencies:**
<dependencies>

**Package Manager:** <package_manager>

Check for: known CVEs, outdated packages with vulnerabilities, supply chain risks.

Return JSON:
{
  "findings": [
    {
      "package": "package name",
      "version": "current version",
      "severity": "critical|high|medium|low",
      "cve": "CVE-XXXX-XXXXX or N/A",
      "description": "vulnerability description",
      "fix_version": "safe version to upgrade to",
      "remediation": "upgrade command"
    }
  ],
  "summary": "dependency audit summary",
  "total_packages": 0,
  "vulnerable_count": 0,
  "risk_score": 0,
  "passed": true
}"""

PENTEST_PROMPT = """Perform a security threat model and penetration testing analysis for this API:

**Service:** <service_name>
**Endpoints:** <endpoints>
**Tech Stack:** <tech_stack>
**Description:** <description>

Identify: authentication bypass, authorization flaws, rate limiting issues, input validation gaps.

Return JSON:
{
  "threats": [
    {
      "threat_id": "T001",
      "category": "Authentication|Authorization|Input Validation|Business Logic|Data Exposure",
      "severity": "critical|high|medium|low",
      "description": "threat description",
      "attack_vector": "how an attacker would exploit this",
      "mitigation": "how to prevent this"
    }
  ],
  "attack_surface": ["list of entry points"],
  "risk_score": 0,
  "summary": "overall security posture assessment",
  "recommendations": ["prioritized list of security improvements"]
}"""
