"""AI provider schemas.

The public schema never includes an encrypted key or any secret material.
"""

from __future__ import annotations

import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, SecretStr, field_validator

from app.models.enums import AIProviderName


class AIProviderCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    provider: AIProviderName
    model: str = Field(min_length=1, max_length=120)
    # Accepted only so the API can explicitly refuse it until secure secret
    # storage exists. It is never logged, persisted, or returned.
    api_key: SecretStr | None = Field(default=None, exclude=True)

    @field_validator("model")
    @classmethod
    def strip_model(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Model cannot be blank.")
        return value


class AIProviderRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    user_id: uuid.UUID
    provider: AIProviderName
    model: str
    key_configured: bool
    created_at: datetime
    updated_at: datetime
