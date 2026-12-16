"""User request/response schemas."""

from __future__ import annotations

import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator, model_validator

from app.utils.validation import is_valid_username, normalize_email, normalize_username


class UserRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    username: str
    email: EmailStr
    is_active: bool
    created_at: datetime
    updated_at: datetime


class UserUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    username: str | None = Field(default=None, max_length=120)
    email: EmailStr | None = Field(default=None, max_length=320)

    @field_validator("username")
    @classmethod
    def validate_username(cls, value: str | None) -> str | None:
        if value is None:
            return None
        normalized = normalize_username(value)
        if not is_valid_username(normalized):
            raise ValueError(
                "Username must be 3-50 characters and contain only letters, numbers, '.', '_', or '-'."
            )
        return normalized

    @field_validator("email")
    @classmethod
    def normalize_email_value(cls, value: EmailStr | None) -> str | None:
        return None if value is None else normalize_email(str(value))

    @model_validator(mode="after")
    def require_at_least_one_field(self) -> "UserUpdate":
        if self.username is None and self.email is None:
            raise ValueError("Provide at least one field to update.")
        return self
