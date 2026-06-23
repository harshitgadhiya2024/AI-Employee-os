import os

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql+asyncpg://aiemployee:aiemployee_secret@postgres:5432/aiemployee_os")
if DATABASE_URL.startswith("postgresql://"):
    DATABASE_URL = DATABASE_URL.replace("postgresql://", "postgresql+asyncpg://", 1)
elif DATABASE_URL.startswith("postgres://"):
    DATABASE_URL = DATABASE_URL.replace("postgres://", "postgresql+asyncpg://", 1)

KIE_API_KEY    = os.getenv("KIE_API_KEY", "")
KIE_BASE_URL   = os.getenv("KIE_BASE_URL", "https://api.kie.ai/v1")
CLAUDE_MODEL   = os.getenv("CLAUDE_MODEL", "claude-sonnet-4-6")
GEMINI_MODEL   = os.getenv("GEMINI_MODEL", "gemini-2.0-flash")   # kept for backward compat

TASK_SERVICE_URL    = os.getenv("TASK_SERVICE_URL",    "http://task-service:8002")
MEMORY_SERVICE_URL  = os.getenv("MEMORY_SERVICE_URL",  "http://memory-service:8003")
GITHUB_SERVICE_URL  = os.getenv("GITHUB_SERVICE_URL",  "http://github-service:8004")
RABBITMQ_URL        = os.getenv("RABBITMQ_URL", "amqp://aiemployee:aiemployee_secret@rabbitmq:5672/")
