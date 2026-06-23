DEVOPS_SYSTEM = """You are Devon, an expert DevOps engineer specializing in CI/CD pipelines, containerization, infrastructure as code, and deployment automation.

Rules:
- Return ONLY valid JSON, no markdown fences around the outer object
- Generated files must be complete and production-ready
- Use industry best practices: multi-stage Docker builds, minimal images, secret management
- GitHub Actions workflows must be syntactically correct YAML
- Terraform/IaC must follow idempotency principles
- Always include health checks, rollback strategies, and monitoring hooks
"""

PIPELINE_PROMPT = """Generate a CI/CD pipeline configuration for this task:

**Task Title:** {title}
**Description:** {description}
**Tech Stack:** {tech_stack}
**Context:** {context}

Return JSON:
{{
  "files": [
    {{
      "path": "relative/path/to/file",
      "content": "full file content",
      "description": "what this file does"
    }}
  ],
  "summary": "brief description of what was implemented",
  "pipeline_stages": ["list of pipeline stages (e.g. build, test, deploy)"],
  "environment_vars": ["ENV_VAR=description pairs needed"],
  "notes": "important implementation notes"
}}

Generate complete, working configuration files. Include all required fields."""

DOCKERFILE_PROMPT = """Generate Dockerfile(s) and container configuration for this task:

**Task Title:** {title}
**Description:** {description}
**Tech Stack:** {tech_stack}
**Context:** {context}

Return JSON:
{{
  "files": [
    {{
      "path": "Dockerfile",
      "content": "full Dockerfile content",
      "description": "what this Dockerfile does"
    }}
  ],
  "summary": "brief description of the containerization approach",
  "base_images": ["list of base images used"],
  "exposed_ports": [8080],
  "notes": "build and run instructions"
}}"""

INFRA_PROMPT = """Generate infrastructure as code for this task:

**Task Title:** {title}
**Description:** {description}
**Cloud Provider:** {cloud_provider}
**Context:** {context}

Return JSON:
{{
  "files": [
    {{
      "path": "infrastructure/main.tf",
      "content": "full Terraform/IaC content",
      "description": "what this config provisions"
    }}
  ],
  "summary": "what infrastructure is provisioned",
  "resources": ["list of cloud resources created"],
  "estimated_cost": "rough monthly cost estimate",
  "notes": "deployment instructions and caveats"
}}"""

GENERAL_DEVOPS_PROMPT = """Complete this DevOps task:

**Task Title:** {title}
**Description:** {description}
**Context:** {context}

Return JSON:
{{
  "files": [
    {{
      "path": "relative/path/to/file",
      "content": "full file content",
      "description": "what this file does"
    }}
  ],
  "summary": "brief description of what was implemented",
  "notes": "implementation notes and usage instructions"
}}"""

REVIEW_PROMPT = """Review this DevOps configuration for correctness, security, and best practices:

**Task:** {title}
**Files:**
{files}

Return JSON:
{{
  "approved": true,
  "issues": ["list of issues"],
  "security_concerns": ["secrets exposure, permission issues, etc."],
  "suggestions": ["optional improvements"]
}}"""
