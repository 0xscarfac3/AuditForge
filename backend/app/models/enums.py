"""Enumerations shared by ORM models, schemas, and services."""

from __future__ import annotations

from enum import StrEnum
from typing import TypeVar

from sqlalchemy import Enum as SAEnum

EnumType = TypeVar("EnumType", bound=StrEnum)


class ScanStatus(StrEnum):
    PENDING = "pending"
    RUNNING = "running"
    COMPLETED = "completed"
    FAILED = "failed"
    CANCELLED = "cancelled"


class Severity(StrEnum):
    CRITICAL = "critical"
    HIGH = "high"
    MEDIUM = "medium"
    LOW = "low"
    INFORMATIONAL = "informational"


class Confidence(StrEnum):
    HIGH = "high"
    MEDIUM = "medium"
    LOW = "low"


class VulnerabilityStatus(StrEnum):
    OPEN = "open"
    IN_PROGRESS = "in-progress"
    RESOLVED = "resolved"
    FALSE_POSITIVE = "false-positive"


class ReportStatus(StrEnum):
    PENDING = "pending"
    GENERATING = "generating"
    READY = "ready"
    FAILED = "failed"


class AIProviderName(StrEnum):
    ANTHROPIC = "anthropic"
    OPENAI = "openai"
    GOOGLE = "google"
    LOCAL = "local"


def enum_column(
    enum_class: type[EnumType],
    *,
    name: str,
    length: int = 20,
) -> SAEnum:
    """A portable string enum column with a database CHECK constraint.

    Keeping enums as varchar + CHECK avoids PostgreSQL-native enum migration
    pain while still rejecting invalid values at the database boundary.
    """

    return SAEnum(
        enum_class,
        native_enum=False,
        length=length,
        values_callable=lambda values: [member.value for member in values],
        name=name,
        create_constraint=True,
        validate_strings=True,
    )
