"""Small validation/normalization helpers shared by schemas and services."""

from __future__ import annotations

import re

USERNAME_PATTERN = re.compile(r"^[a-z0-9][a-z0-9._-]{2,49}$")
_WHITESPACE_OR_UNSAFE = re.compile(r"[^a-z0-9._-]+")


def normalize_email(value: str) -> str:
    """Email addresses are stored normalized, never as supplied casing."""

    return value.strip().lower()


def normalize_username(value: str) -> str:
    """Create a predictable, case-insensitive username.

    The frontend currently calls its display field ``name``. Accepting that
    field and turning it into a URL-safe username keeps registration usable
    without storing an unvalidated arbitrary identifier.
    """

    normalized = _WHITESPACE_OR_UNSAFE.sub("-", value.strip().lower())
    return normalized.strip("-._")


def is_valid_username(value: str) -> bool:
    return bool(USERNAME_PATTERN.fullmatch(value))
