"""Application configuration loaded from environment variables."""

from __future__ import annotations

from functools import lru_cache
from typing import Literal

from pydantic import Field, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy.engine import make_url


class Settings(BaseSettings):
    """Runtime settings for the AuditForge API.

    Values are read from the process environment, with an optional local
    ``.env`` file for development. No credentials belong in source control.
    """

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    app_name: str = "AuditForge API"
    app_version: str = "0.1.0"
    environment: Literal["development", "test", "production"] = "development"

    database_url: str = Field(
        description="PostgreSQL DSN using the psycopg 3 driver.",
        examples=["postgresql+psycopg://postgres:password@localhost:5432/auditforge"],
    )
    database_echo: bool = False
    database_connect_timeout_seconds: int = Field(default=5, ge=1, le=60)

    secret_key: str = Field(
        min_length=32,
        description="Signing key for JWT access tokens. Generate with openssl rand -hex 32.",
    )
    access_token_expire_minutes: int = Field(default=30, ge=1, le=1440)
    jwt_algorithm: Literal["HS256"] = "HS256"
    jwt_issuer: str = "auditforge"

    frontend_origin: str = "http://localhost:5173"
    api_v1_prefix: str = "/api/v1"

    @field_validator("database_url")
    @classmethod
    def validate_database_url(cls, value: str) -> str:
        value = value.strip()
        try:
            url = make_url(value)
        except Exception as exc:  # noqa: BLE001 - convert parser errors to config errors
            raise ValueError("DATABASE_URL is not a valid SQLAlchemy URL.") from exc
        if url.get_backend_name() != "postgresql":
            raise ValueError("DATABASE_URL must point to PostgreSQL.")
        if not url.drivername.endswith("psycopg"):
            raise ValueError("DATABASE_URL must use the 'postgresql+psycopg' driver.")
        if not url.database:
            raise ValueError("DATABASE_URL must include a database name.")
        return value

    @field_validator("frontend_origin")
    @classmethod
    def validate_frontend_origin(cls, value: str) -> str:
        origins = [origin.strip().rstrip("/") for origin in value.split(",") if origin.strip()]
        if not origins:
            raise ValueError("FRONTEND_ORIGIN must contain at least one origin.")
        if "*" in origins:
            raise ValueError("Wildcard CORS origins are not allowed.")
        for origin in origins:
            if not origin.startswith(("http://", "https://")):
                raise ValueError("FRONTEND_ORIGIN entries must be http:// or https:// URLs.")
        return ",".join(origins)

    @field_validator("api_v1_prefix")
    @classmethod
    def validate_api_prefix(cls, value: str) -> str:
        value = "/" + value.strip().strip("/")
        if value == "/":
            raise ValueError("API_V1_PREFIX cannot be the root path.")
        return value

    @model_validator(mode="after")
    def reject_placeholder_secret_in_production(self) -> "Settings":
        if self.environment == "production" and self.secret_key.lower().startswith(
            ("replace_", "change_me", "dev_", "test_")
        ):
            raise ValueError("SECRET_KEY must be replaced with a secure random value in production.")
        return self

    @property
    def cors_origins(self) -> list[str]:
        return [origin for origin in self.frontend_origin.split(",") if origin]

    @property
    def access_token_expire_seconds(self) -> int:
        return self.access_token_expire_minutes * 60


@lru_cache
def get_settings() -> Settings:
    """Return the cached application settings."""

    return Settings()
