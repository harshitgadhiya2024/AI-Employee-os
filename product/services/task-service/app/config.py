import os

from pydantic_settings import BaseSettings

GITHUB_SERVICE_URL = os.getenv("GITHUB_SERVICE_URL", "http://github-service:8004")
EXECUTION_SERVICE_URL = os.getenv("EXECUTION_SERVICE_URL", "http://execution-service:8005")

RUNNING_TASK_STATUSES = ("assigned", "in_progress", "awaiting_approval", "qa")


class Settings(BaseSettings):
    DATABASE_URL: str = "postgresql+asyncpg://aiemployee:aiemployee_secret@postgres:5432/aiemployee_os"
    REDIS_URL: str = "redis://redis:6379/0"
    RABBITMQ_URL: str = "amqp://aiemployee:aiemployee_secret@rabbitmq:5672/"
    SUPERVISOR_URL: str = "http://supervisor:8010"
    APP_ENV: str = "development"

    class Config:
        env_file = ".env"
        extra = "ignore"


settings = Settings()
