"""Registration, login, token handling, and account-state tests."""

from __future__ import annotations

from datetime import UTC, datetime, timedelta

import jwt
from sqlalchemy import select

from app.core.config import get_settings
from app.core.security import create_access_token
from app.models.user import User
from tests.helpers import DEFAULT_PASSWORD, make_user, register_user


def test_register_returns_token_and_public_user_only(client, db_session):
    response = client.post(
        "/api/v1/auth/register",
        json={
            "username": "Alice",
            "email": "Alice@Example.com",
            "password": DEFAULT_PASSWORD,
        },
    )

    assert response.status_code == 201, response.text
    body = response.json()
    assert body["token_type"] == "bearer"
    assert body["expires_in"] == 30 * 60
    assert body["access_token"]
    assert body["user"]["username"] == "alice"
    assert body["user"]["email"] == "alice@example.com"
    assert body["user"]["is_active"] is True
    assert body["user"]["id"]
    assert "password" not in response.text.lower()
    assert "argon2" not in response.text.lower()

    stored = db_session.scalar(select(User).where(User.username == "alice"))
    assert stored is not None
    assert stored.hashed_password != DEFAULT_PASSWORD
    assert stored.hashed_password.startswith("$argon2id$")


def test_register_accepts_the_frontend_name_field(client):
    response = client.post(
        "/api/v1/auth/register",
        json={
            "name": "Bob Smith",
            "email": "bob@example.com",
            "password": DEFAULT_PASSWORD,
        },
    )

    assert response.status_code == 201, response.text
    assert response.json()["user"]["username"] == "bob-smith"


def test_register_rejects_duplicate_email_case_insensitively(client):
    register_user(client, username="alice", email="alice@example.com")

    response = client.post(
        "/api/v1/auth/register",
        json={
            "username": "alice-two",
            "email": "ALICE@EXAMPLE.COM",
            "password": DEFAULT_PASSWORD,
        },
    )

    assert response.status_code == 409
    assert response.json()["detail"] == "An account with this email already exists."


def test_register_rejects_duplicate_username_case_insensitively(client):
    register_user(client, username="alice", email="alice@example.com")

    response = client.post(
        "/api/v1/auth/register",
        json={
            "username": "ALICE",
            "email": "other@example.com",
            "password": DEFAULT_PASSWORD,
        },
    )

    assert response.status_code == 409
    assert response.json()["detail"] == "That username is already taken."


def test_register_rejects_weak_passwords_and_bad_email(client):
    weak_passwords = [
        "short",
        "alllowercase1!",
        "ALLUPPERCASE1!",
        "NoDigitsHere!",
        "NoSymbols1234",
    ]
    for password in weak_passwords:
        response = client.post(
            "/api/v1/auth/register",
            json={"username": "weak", "email": "weak@example.com", "password": password},
        )
        assert response.status_code == 422, password

    response = client.post(
        "/api/v1/auth/register",
        json={"username": "invalid", "email": "not-an-email", "password": DEFAULT_PASSWORD},
    )
    assert response.status_code == 422


def test_register_rejects_overlong_email(client):
    response = client.post(
        "/api/v1/auth/register",
        json={
            "username": "long-email",
            "email": f"{'a' * 310}@example.com",
            "password": DEFAULT_PASSWORD,
        },
    )

    assert response.status_code == 422


def test_register_rejects_unknown_fields(client):
    response = client.post(
        "/api/v1/auth/register",
        json={
            "username": "alice",
            "email": "alice@example.com",
            "password": DEFAULT_PASSWORD,
            "is_admin": True,
        },
    )

    assert response.status_code == 422
    assert response.json()["detail"] == "Request validation failed."


def test_login_normalizes_email_and_returns_a_token(client):
    register_user(client, username="alice", email="alice@example.com")

    response = client.post(
        "/api/v1/auth/login",
        json={"email": "ALICE@Example.com", "password": DEFAULT_PASSWORD},
    )

    assert response.status_code == 200, response.text
    assert response.json()["user"]["email"] == "alice@example.com"
    assert response.json()["access_token"]


def test_login_rejects_wrong_password_and_unknown_email_identically(client):
    register_user(client, username="alice", email="alice@example.com")

    wrong_password = client.post(
        "/api/v1/auth/login",
        json={"email": "alice@example.com", "password": "Wr0ng!Passw0rd"},
    )
    unknown_email = client.post(
        "/api/v1/auth/login",
        json={"email": "nobody@example.com", "password": DEFAULT_PASSWORD},
    )

    assert wrong_password.status_code == 401
    assert unknown_email.status_code == 401
    assert wrong_password.json() == unknown_email.json()
    assert wrong_password.json()["detail"] == "Incorrect email or password."
    assert wrong_password.headers["www-authenticate"] == "Bearer"


def test_inactive_user_cannot_log_in(client, db_session):
    make_user(db_session, username="inactive", is_active=False)

    response = client.post(
        "/api/v1/auth/login",
        json={"email": "inactive@example.com", "password": DEFAULT_PASSWORD},
    )

    assert response.status_code == 403
    assert response.json()["detail"] == "This account is inactive."


def test_me_requires_a_valid_bearer_token(client):
    missing = client.get("/api/v1/auth/me")
    malformed = client.get(
        "/api/v1/auth/me", headers={"Authorization": "Bearer not-a-jwt"}
    )
    wrong_scheme = client.get(
        "/api/v1/auth/me", headers={"Authorization": f"Basic {DEFAULT_PASSWORD}"}
    )

    assert missing.status_code == 401
    assert missing.json()["detail"] == "Not authenticated."
    assert wrong_scheme.status_code == 401
    assert wrong_scheme.json()["detail"] == "Not authenticated."
    assert malformed.status_code == 401
    assert malformed.json()["detail"] == "Could not validate credentials."

    for response in (missing, malformed, wrong_scheme):
        assert response.headers["www-authenticate"] == "Bearer"


def test_me_rejects_expired_and_wrongly_signed_tokens(client, db_session):
    user = make_user(db_session, username="alice")

    expired = create_access_token(str(user.id), expires_delta=timedelta(seconds=-5))
    settings = get_settings()
    forged = jwt.encode(
        {
            "sub": str(user.id),
            "type": "access",
            "iat": datetime.now(UTC),
            "exp": datetime.now(UTC) + timedelta(minutes=5),
            "iss": settings.jwt_issuer,
        },
        "attacker-controlled-secret-key-0123456789abcdef",
        algorithm="HS256",
    )

    for token in (expired, forged):
        response = client.get(
            "/api/v1/auth/me", headers={"Authorization": f"Bearer {token}"}
        )
        assert response.status_code == 401
        assert response.json()["detail"] == "Could not validate credentials."


def test_token_for_deleted_or_unknown_user_is_rejected(client):
    import uuid

    token = create_access_token(str(uuid.uuid4()))

    response = client.get(
        "/api/v1/auth/me", headers={"Authorization": f"Bearer {token}"}
    )

    assert response.status_code == 401


def test_token_for_inactive_user_is_rejected(client, db_session):
    user = make_user(db_session, username="inactive", is_active=False)
    token = create_access_token(str(user.id))

    response = client.get(
        "/api/v1/auth/me", headers={"Authorization": f"Bearer {token}"}
    )

    assert response.status_code == 403
    assert response.json()["detail"] == "This account is inactive."


def test_me_returns_the_authenticated_user(client):
    body, headers = register_user(client, username="alice", email="alice@example.com")

    response = client.get("/api/v1/auth/me", headers=headers)

    assert response.status_code == 200
    assert response.json()["id"] == body["user"]["id"]
    assert response.json()["email"] == "alice@example.com"


def test_login_requires_email_and_password(client):
    response = client.post("/api/v1/auth/login", json={"email": "alice@example.com"})

    assert response.status_code == 422
    assert response.json()["detail"] == "Request validation failed."
    assert any("password" in error["loc"] for error in response.json()["errors"])
