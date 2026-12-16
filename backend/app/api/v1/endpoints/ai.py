"""AI provider configuration endpoints.

AI analysis is not implemented. Provider metadata can be stored, but secure
secret storage is not available yet, so submitted API keys are rejected.
"""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Response, status

from app.api.deps import CurrentUser, DbSession
from app.models.ai_provider import AIProvider
from app.schemas.ai import AIProviderCreate, AIProviderRead
from app.services.ai_service import create_ai_provider, delete_ai_provider, list_ai_providers

router = APIRouter()


@router.get("/providers", response_model=list[AIProviderRead])
def list_providers(current_user: CurrentUser, db: DbSession) -> list[AIProvider]:
    return list_ai_providers(db, current_user)


@router.post(
    "/providers",
    response_model=AIProviderRead,
    status_code=status.HTTP_201_CREATED,
)
def create_provider(
    payload: AIProviderCreate,
    current_user: CurrentUser,
    db: DbSession,
) -> AIProvider:
    return create_ai_provider(db, current_user, payload)


@router.delete("/providers/{provider_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_provider(
    provider_id: uuid.UUID,
    current_user: CurrentUser,
    db: DbSession,
) -> Response:
    delete_ai_provider(db, current_user, provider_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
