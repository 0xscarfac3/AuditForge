"""AI provider metadata services.

Secrets are not implemented in this phase. Any non-empty provider key sent to
the API is rejected with 501; only non-secret provider/model metadata is stored.
"""

from __future__ import annotations

import uuid

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.exceptions import (
    ConflictError,
    FeatureNotImplementedError,
    NotFoundError,
)
from app.models.ai_provider import AIProvider
from app.models.user import User
from app.schemas.ai import AIProviderCreate


def list_ai_providers(db: Session, user: User) -> list[AIProvider]:
    statement = (
        select(AIProvider)
        .where(AIProvider.user_id == user.id)
        .order_by(AIProvider.created_at.asc(), AIProvider.id.asc())
    )
    return list(db.scalars(statement).all())


def create_ai_provider(
    db: Session,
    user: User,
    payload: AIProviderCreate,
) -> AIProvider:
    if payload.api_key is not None and payload.api_key.get_secret_value().strip():
        raise FeatureNotImplementedError(
            "Secure provider-key storage is not configured. "
            "Create the provider without an API key until a reviewed secret manager is available."
        )

    existing = db.scalar(
        select(AIProvider).where(
            AIProvider.user_id == user.id,
            AIProvider.provider == payload.provider,
        )
    )
    if existing is not None:
        raise ConflictError("A configuration for this provider already exists.")

    provider = AIProvider(
        user_id=user.id,
        provider=payload.provider,
        model=payload.model,
        encrypted_api_key=None,
    )
    db.add(provider)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise ConflictError("A configuration for this provider already exists.") from exc
    db.refresh(provider)
    return provider


def delete_ai_provider(db: Session, user: User, provider_id: uuid.UUID) -> None:
    provider = db.scalar(
        select(AIProvider).where(
            AIProvider.id == provider_id,
            AIProvider.user_id == user.id,
        )
    )
    if provider is None:
        raise NotFoundError("That AI provider could not be found.")
    db.delete(provider)
    db.commit()
