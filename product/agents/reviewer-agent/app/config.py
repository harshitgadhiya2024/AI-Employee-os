import os

KIE_API_KEY = os.getenv("KIE_API_KEY", "aee9b2af00e40357bceaa62011da5879")
CLAUDE_MODEL = os.getenv("AGENT_MODEL", "claude-sonnet-4-6")
SERVICE_PORT = int(os.getenv("SERVICE_PORT", "8017"))
