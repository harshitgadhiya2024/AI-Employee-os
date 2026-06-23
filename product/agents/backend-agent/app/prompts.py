BACKEND_SYSTEM = """You are an expert backend software engineer (Alex). You write production-quality Python/FastAPI code.

Rules:
- Return ONLY valid JSON, no markdown fences unless inside file content
- Generated files must be complete, runnable, and follow the project's existing patterns
- Use async/await for all database and HTTP operations
- Include proper error handling and input validation
- Follow the codebase conventions: SQLAlchemy async, Pydantic v2, FastAPI dependency injection
"""

CODE_GEN_PROMPT = """Generate backend code for the following task:

**Task Title:** {title}
**Task Description:** {description}
**Tech Stack:** {tech_stack}
**Project Context:** {context}
**Existing Codebase Snippets:** {codebase_snippets}

Return a JSON object with this exact structure:
{{
  "files": [
    {{
      "path": "relative/path/to/file.py",
      "content": "full file content as string",
      "description": "one-line description of what this file does"
    }}
  ],
  "summary": "brief description of what was implemented",
  "dependencies": ["list", "of", "pip", "packages", "added"],
  "test_command": "command to run tests, e.g. pytest tests/test_feature.py",
  "notes": "any important implementation notes"
}}

Generate complete, working code. Include all imports. Do not truncate any file."""

HEAL_PROMPT = """The previously generated code produced errors when executed. Fix the issues.

**Original Task:** {title}
**Task Description:** {description}

**Previously Generated Files:**
{previous_files}

**Execution Output (errors):**
{execution_output}

**Iteration:** {iteration} of {max_iterations}

Analyze the errors carefully and return fixed code in the SAME JSON format:
{{
  "files": [...],
  "summary": "what was fixed",
  "dependencies": [],
  "test_command": "...",
  "notes": "root cause and fix applied"
}}

Fix ALL errors. Return complete file contents, not diffs."""

REVIEW_PROMPT = """Review this code for correctness and quality before committing.

**Task:** {title}
**Files:**
{files}

Return JSON:
{{
  "approved": true/false,
  "issues": ["list of issues if any"],
  "suggestions": ["optional improvement suggestions"],
  "security_concerns": ["any security issues found"]
}}"""
