from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    JWT_SECRET_KEY: str = "change_this_secret"
    JWT_ALGORITHM: str = "HS256"
    AUTH_SERVICE_URL: str = "http://auth-service:8001"
    TASK_SERVICE_URL: str = "http://task-service:8002"
    MEMORY_SERVICE_URL: str = "http://memory-service:8003"
    GITHUB_SERVICE_URL: str = "http://github-service:8004"
    EXECUTION_SERVICE_URL: str = "http://execution-service:8005"
    NOTIFICATION_SERVICE_URL: str = "http://notification-service:8006"
    SLACK_SERVICE_URL: str = "http://slack-service:8007"
    SUPERVISOR_URL: str = "http://supervisor:8010"
    PM_AGENT_URL: str = "http://pm-agent:8011"
    BACKEND_AGENT_URL: str = "http://backend-agent:8012"
    FRONTEND_AGENT_URL: str = "http://frontend-agent:8013"
    QA_AGENT_URL: str = "http://qa-agent:8014"
    DEVOPS_AGENT_URL: str = "http://devops-agent:8015"
    SECURITY_AGENT_URL: str = "http://security-agent:8016"
    REVIEWER_AGENT_URL: str = "http://reviewer-agent:8017"
    REDIS_URL: str = "redis://redis:6379/0"
    RATE_LIMIT_PER_MINUTE: int = 120
    APP_ENV: str = "development"

    class Config:
        env_file = ".env"
        extra = "ignore"


settings = Settings()
