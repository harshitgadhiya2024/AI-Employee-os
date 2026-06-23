"""Route table: maps gateway paths → downstream service URLs."""

from .config import settings

# Each entry: (path_prefix, downstream_base_url)
# The gateway strips the prefix and forwards the rest to the downstream URL.
ROUTE_TABLE: list[tuple[str, str]] = [
    # Auth service
    ("/api/v1/auth", settings.AUTH_SERVICE_URL + "/auth"),
    ("/api/v1/users", settings.AUTH_SERVICE_URL + "/users"),

    # Task service
    ("/api/v1/tasks", settings.TASK_SERVICE_URL + "/tasks"),
    ("/api/v1/projects", settings.TASK_SERVICE_URL + "/projects"),
    ("/api/v1/platform-agents", settings.TASK_SERVICE_URL + "/agents"),
    ("/api/v1/approvals", settings.TASK_SERVICE_URL + "/approvals"),

    # Memory service
    ("/api/v1/memory", settings.MEMORY_SERVICE_URL + "/memory"),

    # GitHub service (OAuth only — each company connects their own GitHub account)
    ("/api/v1/github", settings.GITHUB_SERVICE_URL),

    # Execution service
    ("/api/v1/execution", settings.EXECUTION_SERVICE_URL + "/execution"),

    # Notification service
    ("/api/v1/notifications", settings.NOTIFICATION_SERVICE_URL + "/notifications"),

    # Slack service
    ("/api/v1/slack", settings.SLACK_SERVICE_URL + "/slack"),
    ("/webhooks/slack", settings.SLACK_SERVICE_URL + "/webhooks/slack"),

    # Agent endpoints
    ("/api/v1/agents/supervisor", settings.SUPERVISOR_URL + "/supervisor"),
    ("/api/v1/agents/pm", settings.PM_AGENT_URL + "/pm"),
    ("/api/v1/agents/backend", settings.BACKEND_AGENT_URL + "/backend"),
    ("/api/v1/agents/frontend", settings.FRONTEND_AGENT_URL + "/frontend"),
    ("/api/v1/agents/qa", settings.QA_AGENT_URL + "/qa"),
    ("/api/v1/agents/devops", settings.DEVOPS_AGENT_URL + "/devops"),
    ("/api/v1/agents/security", settings.SECURITY_AGENT_URL + "/security"),
    ("/api/v1/agents/reviewer", settings.REVIEWER_AGENT_URL + "/reviewer"),
]


def resolve(path: str) -> str | None:
    """Return the full downstream URL for a given request path, or None if no match."""
    for prefix, target_base in ROUTE_TABLE:
        if path.startswith(prefix):
            suffix = path[len(prefix):]
            return target_base + suffix
    return None
