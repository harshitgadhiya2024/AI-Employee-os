import os

WORKSPACE_ROOT = os.getenv("WORKSPACE_ROOT", "/workspaces")
EXECUTION_TIMEOUT = int(os.getenv("EXECUTION_TIMEOUT", "120"))  # seconds per job
DOCKER_IMAGE_PYTHON = os.getenv("DOCKER_IMAGE_PYTHON", "python:3.12-slim")
DOCKER_IMAGE_NODE   = os.getenv("DOCKER_IMAGE_NODE",   "node:20-alpine")
TASK_SERVICE_URL    = os.getenv("TASK_SERVICE_URL", "http://task-service:8002")
MAX_OUTPUT_BYTES    = int(os.getenv("MAX_OUTPUT_BYTES", str(1024 * 1024)))  # 1 MB
