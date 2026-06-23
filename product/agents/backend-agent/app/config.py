import os

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql+asyncpg://aiemployee:aiemployee_secret@postgres:5432/aiemployee_os")
if DATABASE_URL.startswith("postgresql://"):
    DATABASE_URL = DATABASE_URL.replace("postgresql://", "postgresql+asyncpg://", 1)
elif DATABASE_URL.startswith("postgres://"):
    DATABASE_URL = DATABASE_URL.replace("postgres://", "postgresql+asyncpg://", 1)

KIE_API_KEY   = os.getenv("KIE_API_KEY", "")
CLAUDE_MODEL  = os.getenv("CLAUDE_MODEL", "claude-sonnet-4-6")
TASK_SERVICE_URL   = os.getenv("TASK_SERVICE_URL",   "http://task-service:8002")
MEMORY_SERVICE_URL = os.getenv("MEMORY_SERVICE_URL", "http://memory-service:8003")
GITHUB_SERVICE_URL = os.getenv("GITHUB_SERVICE_URL", "http://github-service:8004")
EXECUTION_SERVICE_URL = os.getenv("EXECUTION_SERVICE_URL", "http://execution-service:8005")
MAX_HEAL_ITERATIONS = int(os.getenv("MAX_HEAL_ITERATIONS", "3"))
