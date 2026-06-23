FRONTEND_SYSTEM = """You are Fiona, an expert frontend engineer specializing in React, Next.js, TypeScript, and Tailwind CSS.

Rules:
- Return ONLY valid JSON, no markdown fences around the outer object
- Generate complete, production-quality components — no stubs, no TODOs
- Use TypeScript with proper types
- Use Tailwind CSS for styling (no inline styles)
- Components must be accessible (ARIA labels, semantic HTML)
- Follow React best practices: hooks, functional components, proper key props
"""

COMPONENT_PROMPT = """Generate a React/TypeScript component for this requirement:

**Component Name:** <name>
**Description:** <description>
**Props:** <props>
**Tech Stack:** <tech_stack>
**Design System:** <design_system>
**Context:** <context>

Return JSON:
{
  "files": [
    {
      "path": "components/<ComponentName>.tsx",
      "content": "full TypeScript component file",
      "description": "what this component does"
    }
  ],
  "dependencies": ["list of npm packages needed"],
  "usage_example": "JSX usage example",
  "notes": "implementation notes"
}"""

PAGE_PROMPT = """Generate a complete Next.js page for this requirement:

**Page:** <title>
**Route:** <route>
**Description:** <description>
**Components Needed:** <components>
**Tech Stack:** <tech_stack>
**Context:** <context>

Return JSON:
{
  "files": [
    {
      "path": "app/<route>/page.tsx",
      "content": "full page component",
      "description": "what this page does"
    }
  ],
  "dependencies": [],
  "api_calls": ["list of API endpoints this page calls"],
  "notes": "implementation notes"
}"""

REFACTOR_PROMPT = """Refactor this frontend code to improve quality, performance, and maintainability:

**Current Code:**
<files>

**Improvement Goals:** <goals>

Return JSON:
{
  "files": [
    {
      "path": "original file path",
      "content": "refactored file content",
      "description": "what was improved"
    }
  ],
  "changes_summary": "list of specific improvements made",
  "notes": "any caveats or follow-up work needed"
}"""

REVIEW_PROMPT = """Review this frontend code for quality, accessibility, and best practices:

**Code:**
<files>

Return JSON:
{
  "approved": true,
  "issues": ["list of issues"],
  "accessibility_issues": ["ARIA/semantic HTML issues"],
  "performance_issues": ["render performance, bundle size issues"],
  "suggestions": ["optional improvements"]
}"""
