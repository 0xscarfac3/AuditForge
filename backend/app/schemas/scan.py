"""Scan request/response schemas."""

from __future__ import annotations

import uuid
from datetime import datetime

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    HttpUrl,
    field_validator,
)
from pydantic.alias_generators import to_camel

from app.models.enums import ScanStatus


class ScanCreate(BaseModel):
    # Accept both snake_case and the frontend's camelCase input without
    # changing the API's canonical response representation.
    model_config = ConfigDict(
        extra="forbid",
        alias_generator=to_camel,
        populate_by_name=True,
    )

    name: str = Field(min_length=1, max_length=160)
    target_url: HttpUrl

    @field_validator("name")
    @classmethod
    def strip_name(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Scan name cannot be blank.")
        return value

    @field_validator("target_url")
    @classmethod
    def reject_embedded_credentials(cls, value: HttpUrl) -> HttpUrl:
        if value.username or value.password:
            raise ValueError("Target URLs must not contain embedded credentials.")
        if len(str(value)) > 2048:
            raise ValueError("Target URL must be at most 2048 characters.")
        return value


class ScanRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    user_id: uuid.UUID
    name: str
    target_url: str
    status: ScanStatus
    started_at: datetime | None
    completed_at: datetime | None
    created_at: datetime
