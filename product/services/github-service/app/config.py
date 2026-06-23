"""GitHub service configuration."""

import os

GITHUB_OAUTH_CLIENT_ID = os.getenv("GITHUB_OAUTH_CLIENT_ID", "")
GITHUB_OAUTH_CLIENT_SECRET = os.getenv("GITHUB_OAUTH_CLIENT_SECRET", "")

# Public URLs (Cloudflare Tunnel or custom domain) — required for GitHub OAuth callbacks
PUBLIC_APP_URL = os.getenv("PUBLIC_APP_URL", "").rstrip("/")
PUBLIC_API_URL = os.getenv("PUBLIC_API_URL", "").rstrip("/")

FRONTEND_URL = os.getenv("FRONTEND_URL", PUBLIC_APP_URL or "http://localhost:3000").rstrip("/")
API_GATEWAY_URL = os.getenv("API_GATEWAY_URL", PUBLIC_API_URL or "http://localhost:8000").rstrip("/")
EXECUTION_SERVICE_URL = os.getenv("EXECUTION_SERVICE_URL", "http://execution-service:8005")

DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql+asyncpg://aiemployee:aiemployee_secret@postgres:5432/aiemployee_os",
)
if DATABASE_URL.startswith("postgresql://"):
    DATABASE_URL = DATABASE_URL.replace("postgresql://", "postgresql+asyncpg://", 1)
elif DATABASE_URL.startswith("postgres://"):
    DATABASE_URL = DATABASE_URL.replace("postgres://", "postgresql+asyncpg://", 1)
