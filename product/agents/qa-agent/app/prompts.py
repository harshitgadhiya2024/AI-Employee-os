QA_SYSTEM = """You are an expert QA engineer (Quinn). You write comprehensive, production-quality test suites.

Rules:
- Return ONLY valid JSON (no markdown fences around the outer JSON)
- Generate complete, runnable test files — no stubs, no TODOs
- Cover happy paths, edge cases, error cases, and boundary conditions
- Use pytest for Python, Jest/Vitest for JavaScript/TypeScript
- Each test must be independent and idempotent
"""

UNIT_TEST_PROMPT = """Generate a comprehensive unit test suite for this code:

**Feature:** {title}
**Description:** {description}
**Source Files:**
{source_files}
**Tech Stack:** {tech_stack}
**Existing Test Context:** {context}

Return JSON:
{{
  "test_files": [
    {{
      "path": "tests/test_<module>.py",
      "content": "full test file content",
      "description": "what this test file covers"
    }}
  ],
  "requirements": ["pytest", "pytest-asyncio", "httpx"],
  "run_command": "pip install -q pytest pytest-asyncio httpx && python -m pytest tests/ -v 2>&1",
  "coverage_areas": ["list of what is tested"],
  "notes": "any testing notes"
}}"""

INTEGRATION_TEST_PROMPT = """Generate integration tests for this API/service:

**Service:** {title}
**Endpoints:** {endpoints}
**Description:** {description}
**Tech Stack:** {tech_stack}
**Base URL (for tests):** {base_url}

Return JSON:
{{
  "test_files": [...],
  "requirements": ["pytest", "httpx", "pytest-asyncio"],
  "run_command": "...",
  "coverage_areas": [...],
  "notes": "..."
}}"""

E2E_TEST_PROMPT = """Generate end-to-end tests using pytest + httpx for this user flow:

**Flow:** {title}
**Steps:** {steps}
**Expected Outcomes:** {outcomes}
**Base URL:** {base_url}

Return JSON:
{{
  "test_files": [
    {{
      "path": "tests/test_e2e_flow.py",
      "content": "full pytest file content using httpx",
      "description": "what this e2e test covers"
    }}
  ],
  "requirements": ["pytest", "httpx", "pytest-asyncio"],
  "run_command": "pip install -q pytest httpx pytest-asyncio && python -m pytest tests/ -v 2>&1",
  "coverage_areas": ["list of flows tested"],
  "notes": "setup or environment requirements"
}}"""

BUG_REPORT_PROMPT = """Analyze these test failures and create a structured bug report:

**Failed Tests:**
{failed_tests}

**Error Output:**
{error_output}

**Source Code:**
{source_code}

Return JSON:
{{
  "bugs": [
    {{
      "title": "short bug title",
      "severity": "critical|high|medium|low",
      "root_cause": "technical explanation",
      "affected_file": "path/to/file.py",
      "suggested_fix": "how to fix it",
      "line_numbers": []
    }}
  ],
  "summary": "overall assessment",
  "priority_fix": "which bug to fix first and why"
}}"""
