"""
Application configuration using Pydantic Settings.
"""
from typing import List, Optional
from pydantic_settings import BaseSettings
from pydantic import field_validator
import secrets


class Settings(BaseSettings):
    # ─── Application ────────────────────────────────────────────────
    APP_NAME: str = "Timret Matchmaking Platform"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = False
    ENVIRONMENT: str = "development"
    SECRET_KEY: str = secrets.token_urlsafe(32)
    API_V1_PREFIX: str = "/api/v1"

    # ─── Server ──────────────────────────────────────────────────────
    HOST: str = "0.0.0.0"
    PORT: int = 8000
    CORS_ORIGINS: List[str] = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:8000",
    ]

    # ─── Database ────────────────────────────────────────────────────
    DATABASE_URL: str = "sqlite+aiosqlite:///./timret_dev.db"
    DATABASE_POOL_SIZE: int = 10
    DATABASE_MAX_OVERFLOW: int = 20
    DATABASE_POOL_TIMEOUT: int = 30

    # ─── Redis ───────────────────────────────────────────────────────
    REDIS_URL: str = "fakeredis://"
    REDIS_CACHE_TTL: int = 3600

    # ─── JWT ─────────────────────────────────────────────────────────
    JWT_SECRET_KEY: str = secrets.token_urlsafe(32)
    JWT_ALGORITHM: str = "HS256"
    JWT_ACCESS_TOKEN_EXPIRE_MINUTES: int = 60
    JWT_REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    # ─── Security ────────────────────────────────────────────────────
    BCRYPT_ROUNDS: int = 12
    RATE_LIMIT_PER_MINUTE: int = 60
    RATE_LIMIT_AUTH_PER_MINUTE: int = 10
    MAX_LOGIN_ATTEMPTS: int = 5
    LOCKOUT_DURATION_MINUTES: int = 30

    # ─── File Upload ─────────────────────────────────────────────────
    MAX_FILE_SIZE_MB: int = 10
    ALLOWED_IMAGE_TYPES: List[str] = ["image/jpeg", "image/png", "image/webp"]
    MAX_PROFILE_PHOTOS: int = 6

    # ─── AWS S3 ──────────────────────────────────────────────────────
    AWS_ACCESS_KEY_ID: Optional[str] = None
    AWS_SECRET_ACCESS_KEY: Optional[str] = None
    AWS_REGION: str = "us-east-1"
    AWS_S3_BUCKET: str = "timret-media"
    AWS_S3_BASE_URL: Optional[str] = None

    # ─── AI ──────────────────────────────────────────────────────────
    OPENAI_API_KEY: Optional[str] = None
    OPENAI_EMBEDDING_MODEL: str = "text-embedding-3-small"
    OPENAI_CHAT_MODEL: str = "gpt-4o"
    CHROMA_PERSIST_DIR: str = "./data/chroma"
    EMBEDDING_DIMENSION: int = 1536

    # ─── Email ───────────────────────────────────────────────────────
    SENDGRID_API_KEY: Optional[str] = None
    EMAIL_FROM: str = "noreply@timret.com"
    EMAIL_FROM_NAME: str = "Timret"

    # ─── SMS ─────────────────────────────────────────────────────────
    TWILIO_ACCOUNT_SID: Optional[str] = None
    TWILIO_AUTH_TOKEN: Optional[str] = None
    TWILIO_PHONE_NUMBER: Optional[str] = None

    # ─── Celery ──────────────────────────────────────────────────────
    CELERY_BROKER_URL: str = "memory://"
    CELERY_RESULT_BACKEND: str = "cache+memory://"

    # ─── Monitoring ──────────────────────────────────────────────────
    SENTRY_DSN: Optional[str] = None
    LOG_LEVEL: str = "INFO"

    # ─── Matching ────────────────────────────────────────────────────
    MATCH_SCORE_THRESHOLD: float = 40.0
    MAX_DAILY_MATCHES: int = 10
    MAX_PREMIUM_MATCHES: int = 50

    # ─── Pagination ──────────────────────────────────────────────────
    DEFAULT_PAGE_SIZE: int = 20
    MAX_PAGE_SIZE: int = 100

    @field_validator("CORS_ORIGINS", mode="before")
    @classmethod
    def parse_cors(cls, v):
        if isinstance(v, str):
            return [i.strip() for i in v.split(",") if i.strip()]
        return v

    @field_validator("OPENAI_API_KEY", "SENDGRID_API_KEY",
                     "TWILIO_ACCOUNT_SID", "TWILIO_AUTH_TOKEN",
                     "TWILIO_PHONE_NUMBER", "AWS_ACCESS_KEY_ID",
                     "AWS_SECRET_ACCESS_KEY", "SENTRY_DSN",
                     "AWS_S3_BASE_URL", mode="before")
    @classmethod
    def empty_str_to_none(cls, v):
        if v == "" or v == "None":
            return None
        return v

    model_config = {
        "env_file": ".env",
        "env_file_encoding": "utf-8",
        "case_sensitive": True,
        "extra": "ignore",
    }


settings = Settings()
