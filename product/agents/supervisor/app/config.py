import os

KIE_API_KEY = os.getenv("KIE_API_KEY", "aee9b2af00e40357bceaa62011da5879")
CLAUDE_MODEL = os.getenv("AGENT_MODEL", "claude-sonnet-4-6")
SERVICE_PORT = int(os.getenv("SERVICE_PORT", "8010"))

# Internal agent URLs (Docker service names resolve within the network)
AGENT_URLS = {
    "pm":        os.getenv("PM_AGENT_URL",       "http://aiemployee_pm_agent:8011"),
    "backend":   os.getenv("BACKEND_AGENT_URL",  "http://aiemployee_backend_agent:8012"),
    "frontend":  os.getenv("FRONTEND_AGENT_URL", "http://aiemployee_frontend_agent:8013"),
    "qa":        os.getenv("QA_AGENT_URL",        "http://aiemployee_qa_agent:8014"),
    "security":  os.getenv("SECURITY_AGENT_URL", "http://aiemployee_security_agent:8016"),
    "reviewer":  os.getenv("REVIEWER_AGENT_URL", "http://aiemployee_reviewer_agent:8017"),
    "execution": os.getenv("EXECUTION_SVC_URL",  "http://aiemployee_execution_service:8005"),
}
