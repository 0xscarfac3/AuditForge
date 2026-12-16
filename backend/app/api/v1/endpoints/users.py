"""Current-user profile endpoints."""

from __future__ import annotations

from fastapi import APIRouter

from app.api.deps import CurrentUser, DbSession
from app.models.user import User
from app.schemas.user import UserRead, UserUpdate
from app.services.auth_service import update_user

router = APIRouter()


@router.get("/me", response_model=UserRead)
def get_me(current_user: CurrentUser) -> User:
    return current_user


@router.patch("/me", response_model=UserRead)
def patch_me(payload: UserUpdate, current_user: CurrentUser, db: DbSession) -> User:
    return update_user(db, current_user, payload)
