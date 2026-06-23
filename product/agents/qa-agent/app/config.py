import os

KIE_API_KEY   = os.getenv("KIE_API_KEY", "")
CLAUDE_MODEL  = os.getenv("CLAUDE_MODEL", "claude-sonnet-4-6")
TASK_SERVICE_URL      = os.getenv("TASK_SERVICE_URL",      "http://task-service:8002")
EXECUTION_SERVICE_URL = os.getenv("EXECUTION_SERVICE_URL", "http://execution-service:8005")
