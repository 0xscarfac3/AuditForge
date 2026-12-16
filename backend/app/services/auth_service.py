"""Authentication and profile application services."""

from __future__ import annotations

from sqlalchemy import or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.exceptions import (
    AuthenticationError,
    ConflictError,
    ForbiddenError,
)
from app.core.security import create_access_token, hash_password, verify_password
from app.models.user import User
from app.schemas.auth import LoginRequest, RegisterRequest
from app.schemas.user import UserUpdate
from app.utils.validation import normalize_email, normalize_username


def register_user(db: Session, payload: RegisterRequest) -> User:
    """Create a user with an Argon2 password hash."""

    username = normalize_username(payload.username or "")
    email = normalize_email(str(payload.email))

    existing = db.scalar(
        select(User).where(or_(User.username == username, User.email == email))
    )
    if existing is not None:
        if existing.email == email:
            raise ConflictError("An account with this email already exists.")
        raise ConflictError("That username is already taken.")

    user = User(
        username=username,
        email=email,
        hashed_password=hash_password(payload.password),
        is_active=True,
    )
    db.add(user)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise ConflictError("Username or email is already in use.") from exc
    db.refresh(user)
    return user


def authenticate_user(db: Session, payload: LoginRequest) -> User:
    """Verify credentials and return an active user."""

    email = normalize_email(str(payload.email))
    user = db.scalar(select(User).where(User.email == email))

    # Use the same response for unknown accounts and wrong passwords so the
    # endpoint does not become an account-enumeration oracle.
    if user is None or not verify_password(payload.password, user.hashed_password):
        raise AuthenticationError("Incorrect email or password.")

    if not user.is_active:
        raise ForbiddenError("This account is inactive.")

    return user


def update_user(db: Session, user: User, payload: UserUpdate) -> User:
    """Update the current user's non-sensitive profile fields."""

    username = normalize_username(payload.username) if payload.username is not None else None
    email = normalize_email(str(payload.email)) if payload.email is not None else None

    if username is None and email is None:
        return user

    conflict = db.scalar(
        select(User).where(
            User.id != user.id,
            or_(
                User.username == username if username is not None else False,
                User.email == email if email is not None else False,
            ),
        )
    )
    if conflict is not None:
        if email is not None and conflict.email == email:
            raise ConflictError("An account with this email already exists.")
        raise ConflictError("That username is already taken.")

    if username is not None:
        user.username = username
    if email is not None:
        user.email = email

    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise ConflictError("Username or email is already in use.") from exc
    db.refresh(user)
    return user


def issue_access_token(user: User) -> str:
    return create_access_token(str(user.id))
