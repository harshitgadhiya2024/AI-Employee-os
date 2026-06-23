from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    DATABASE_URL: str = "postgresql+asyncpg://aiemployee:aiemployee_secret@postgres:5432/aiemployee_os"
    REDIS_URL: str = "redis://redis:6379/0"
    JWT_SECRET_KEY: str = "2e03417c54d7fb279184610f4db1596f20fce61a8357975f027553eee2351362"
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRE_MINUTES: int = 60
    JWT_REFRESH_EXPIRE_DAYS: int = 7
    # Superadmin — separate JWT space
    SUPERADMIN_JWT_SECRET: str = "52d6f28fa83367c91736fc4f3b447c39bb6e64ae15aea92b81b5425fa06f31be"
    SUPERADMIN_JWT_EXPIRE_MINUTES: int = 480
    SUPERADMIN_EMAIL: str = "harshitgadhiya8980@gmail.com"
    SUPERADMIN_PASSWORD: str = "Har@#0401"
    APP_ENV: str = "development"
    LOG_LEVEL: str = "INFO"

    class Config:
        env_file = ".env"
        extra = "ignore"


settings = Settings()
