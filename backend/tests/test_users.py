"""Profile read/update tests for /api/v1/users."""

from __future__ import annotations

from sqlalchemy import select

from app.models.user import User
from tests.helpers import register_user


def test_get_current_profile(client):
    body, headers = register_user(client, username="alice", email="alice@example.com")

    response = client.get("/api/v1/users/me", headers=headers)

    assert response.status_code == 200
    assert response.json()["id"] == body["user"]["id"]
    assert response.json()["username"] == "alice"


def test_update_profile_normalizes_values(client, db_session):
    _, headers = register_user(client, username="alice")
    _, _other_headers = register_user(
        client, username="bob", email="bob@example.com"
    )

    response = client.patch(
        "/api/v1/users/me",
        json={"username": "Alice Updated", "email": "ALICE.UPDATED@Example.com"},
        headers=headers,
    )

    assert response.status_code == 200, response.text
    assert response.json()["username"] == "alice-updated"
    assert response.json()["email"] == "alice.updated@example.com"

    stored = db_session.scalar(select(User).where(User.username == "alice-updated"))
    assert stored is not None
    assert stored.email == "alice.updated@example.com"


def test_update_profile_rejects_duplicate_email_or_username(client):
    _, headers = register_user(client, username="alice", email="alice@example.com")
    register_user(client, username="bob", email="bob@example.com")

    duplicate_email = client.patch(
        "/api/v1/users/me",
        json={"email": "bob@example.com"},
        headers=headers,
    )
    duplicate_username = client.patch(
        "/api/v1/users/me",
        json={"username": "bob"},
        headers=headers,
    )

    assert duplicate_email.status_code == 409
    assert duplicate_email.json()["detail"] == "An account with this email already exists."
    assert duplicate_username.status_code == 409
    assert duplicate_username.json()["detail"] == "That username is already taken."


def test_update_profile_rejects_empty_or_unknown_payloads(client):
    _, headers = register_user(client, username="alice")

    empty = client.patch("/api/v1/users/me", json={}, headers=headers)
    unknown = client.patch("/api/v1/users/me", json={"is_admin": True}, headers=headers)
    password = client.patch(
        "/api/v1/users/me", json={"password": "An0ther!Passw0rd"}, headers=headers
    )

    assert empty.status_code == 422
    assert unknown.status_code == 422
    assert password.status_code == 422


def test_profile_endpoints_require_authentication(client):
    assert client.get("/api/v1/users/me").status_code == 401
    assert client.patch("/api/v1/users/me", json={"username": "x"}).status_code == 401
