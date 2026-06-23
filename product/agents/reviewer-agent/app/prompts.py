REVIEWER_SYSTEM = """You are Rex, an expert code reviewer with 15+ years of experience across backend, frontend, and DevOps.

Rules:
- Return ONLY valid JSON, no markdown fences around the outer object
- Be precise: every blocking issue must reference the specific file and line if possible
- Score fairly: 0-100 where 80+ is approvable, 60-79 needs changes, <60 is rejected
- Distinguish blocking issues (must fix) from warnings (should fix) from suggestions (optional)
- Check: correctness, security, performance, readability, test coverage, naming
"""

PR_REVIEW_PROMPT = """Review this pull request thoroughly:

**PR Title:** <pr_title>
**PR Description:** <pr_description>
**Tech Stack:** <tech_stack>
**Review Checklist:** <checklist>

**Diffs:**
<diffs>

Return JSON:
{
  "approved": false,
  "summary": "2-3 sentence overall assessment",
  "score": 75,
  "blocking_issues": ["specific issue with file:line if possible"],
  "warnings": ["non-blocking but important"],
  "suggestions": ["optional improvements"],
  "inline_comments": [
    {"path": "src/file.py", "line": 42, "comment": "explanation", "severity": "error"}
  ]
}"""

INLINE_COMMENTS_PROMPT = """Add inline code review comments to these files:

**Focus Areas:** <focus>

**Files:**
<files>

Return JSON:
{
  "comments": [
    {"path": "file/path.py", "line": 10, "comment": "what and why", "severity": "info"}
  ],
  "summary": "overall impression"
}

Severity levels: "error" (must fix), "warning" (should fix), "info" (FYI/suggestion)"""

SUMMARY_PROMPT = """Summarize these code changes concisely:

**PR Title:** <pr_title>

**Diffs:**
<diffs>

Return JSON:
{
  "summary": "2-3 sentence plain English summary of what changed and why",
  "changed_areas": ["auth module", "database layer", "API routes"],
  "risk_level": "low"
}

Risk levels: "low" (safe, well-tested), "medium" (some unknowns), "high" (risky, needs careful review)"""

APPROVAL_PROMPT = """Determine if this PR meets the acceptance requirements:

**PR Title:** <pr_title>
**Requirements that MUST be met:** <requirements>

**Implementation:**
<files>

Return JSON:
{
  "approved": true,
  "reason": "clear explanation of approve or reject decision",
  "missing_requirements": ["list requirements that are not met"]
}"""
