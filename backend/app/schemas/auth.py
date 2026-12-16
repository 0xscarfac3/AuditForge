"""Authentication request/response schemas."""

from __future__ import annotations

import re

from pydantic import (
    BaseModel,
    ConfigDict,
    EmailStr,
    Field,
    field_validator,
    model_validator,
)

from app.schemas.user import UserRead
from app.utils.validation import is_valid_username, normalize_email, normalize_username

_LOWERCASE = re.compile(r"[a-z]")
_UPPERCASE = re.compile(r"[A-Z]")
_DIGIT = re.compile(r"\d")
_SYMBOL = re.compile(r"[^A-Za-z0-9]")


class RegisterRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    # ``username`` is the canonical API field. ``name`` is accepted as a
    # compatibility alias because the existing frontend registration form uses
    # a display name. Exactly one of the two must be supplied.
    username: str | None = Field(default=None, max_length=120)
    name: str | None = Field(default=None, max_length=120)
    email: EmailStr = Field(max_length=320)
    password: str = Field(min_length=10, max_length=128, repr=False)

    @field_validator("password")
    @classmethod
    def validate_password_strength(cls, value: str) -> str:
        if not (
            _LOWERCASE.search(value)
            and _UPPERCASE.search(value)
            and _DIGIT.search(value)
            and _SYMBOL.search(value)
        ):
            raise ValueError(
                "Password must include uppercase and lowercase letters, a number, and a symbol."
            )
        return value

    @field_validator("email")
    @classmethod
    def normalize_email_value(cls, value: EmailStr) -> str:
        return normalize_email(str(value))

    @model_validator(mode="after")
    def resolve_username(self) -> "RegisterRequest":
        source = self.username or self.name
        if not source:
            raise ValueError("Provide a username (or name).")
        normalized = normalize_username(source)
        if not is_valid_username(normalized):
            raise ValueError(
                "Username must be 3-50 characters and contain only letters, numbers, '.', '_', or '-'."
            )
        self.username = normalized
        return self


class LoginRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    email: EmailStr = Field(max_length=320)
    password: str = Field(min_length=1, max_length=128, repr=False)

    @field_validator("email")
    @classmethod
    def normalize_email_value(cls, value: EmailStr) -> str:
        return normalize_email(str(value))


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int
    user: UserRead
