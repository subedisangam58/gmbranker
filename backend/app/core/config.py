from urllib.parse import quote
# app/core/config.py
import os
from typing import Optional
from pydantic_settings import BaseSettings
from pydantic import AliasChoices, Field, SecretStr

class Settings(BaseSettings):
    # Application
    APP_NAME: str = "GBR Tracker"
    DEBUG: bool = False
    MAX_SCAN_REQUESTS: int = 1000
    USE_CELERY: bool = False
    SECRET_KEY: str
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440
    PORT: int = 5000  # you have this in .env

    # Database (build from separate DB_* variables)
    DB_HOST: str = "localhost"
    DB_PORT: int = 5434
    DB_USER: str = "postgres"
    DB_PASSWORD: str
    DB_NAME: str = "gbr_tracker"
    DB_ECHO: bool = False

    # Google APIs
    SERPAPI_KEY: SecretStr | None = Field(default=None, validation_alias=AliasChoices("SerpApiKey","SERPAPI_KEY","SERP_API_KEY"))
    GOOGLE_API_KEY: str = ""
    GOOGLE_MAPS_API_KEY: Optional[str] = None

    # Redis and Celery
    REDIS_URL: str = "redis://localhost:6379/0"
    CELERY_BROKER_URL: str = "redis://localhost:6379/0"
    CELERY_RESULT_BACKEND: str = "redis://localhost:6379/0"

    # Email (optional)
    SMTP_HOST: Optional[str] = None
    SMTP_PORT: Optional[int] = None
    SMTP_USER: Optional[str] = None
    SMTP_PASSWORD: Optional[str] = None

    # Frontend
    FRONTEND_URL: str = "http://localhost:5173"
    LOG_LEVEL: str = "INFO"

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        extra = "ignore"  # ignore variables like OPENROUTER_API_KEY, PORT (if defined)

    @property
    def DATABASE_URL(self) -> str:
        """Build async PostgreSQL URL from DB_* components."""
        return f"postgresql+asyncpg://{quote(self.DB_USER, safe='')}:{quote(self.DB_PASSWORD, safe='')}@{self.DB_HOST}:{self.DB_PORT}/{self.DB_NAME}"

    @property
    def GOOGLE_PLACES_API_KEY(self) -> str:
        """Alias for GOOGLE_API_KEY (for compatibility with existing code)."""
        return self.GOOGLE_API_KEY

settings = Settings()
