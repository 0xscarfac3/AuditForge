"""AI provider metadata tests.

Secure secret storage is not available in this phase. The API may store
non-secret provider/model metadata, but must reject any supplied API key and
must never return secret material.
"""

from __future__ import annotations

import uuid

from app.models.enums import AIProviderName
from tests.helpers import make_user


def _login(client, username: str) -> dict[str, str]:
    response = client.post(
        "/api/v1/auth/login",
        json={"email": f"{username}@example.com", "password": "Str0ng!Passw0rd"},
    )
    assert response.status_code == 200, response.text
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


def test_create_provider_stores_metadata_without_a_key(client):
    body, headers = _register(client)

    response = client.post(
        "/api/v1/ai/providers",
        json={"provider": "anthropic", "model": "claude-sonnet-4-5"},
        headers=headers,
    )

    assert response.status_code == 201, response.text
    provider = response.json()
    assert provider["provider"] == "anthropic"
    assert provider["model"] == "claude-sonnet-4-5"
    assert provider["user_id"] == body["user"]["id"]
    assert provider["key_configured"] is False
    assert "api_key" not in provider
    assert "encrypted_api_key" not in provider
    assert "claude" in response.text


def test_provider_api_keys_are_rejected_and_not_persisted(client, db_session):
    _, headers = _register(client)

    response = client.post(
        "/api/v1/ai/providers",
        json={
            "provider": "openai",
            "model": "gpt-5",
            "api_key": "sk-super-secret-value",
        },
        headers=headers,
    )

    assert response.status_code == 501
    assert "secure provider-key storage" in response.json()["detail"].lower()
    assert "sk-super-secret-value" not in response.text

    listed = client.get("/api/v1/ai/providers", headers=headers)
    assert listed.status_code == 200
    assert listed.json() == []


def test_provider_duplicates_are_rejected(client):
    _, headers = _register(client)
    payload = {"provider": "google", "model": "gemini-2.5-pro"}

    first = client.post("/api/v1/ai/providers", json=payload, headers=headers)
    second = client.post("/api/v1/ai/providers", json=payload, headers=headers)

    assert first.status_code == 201
    assert second.status_code == 409
    assert second.json()["detail"] == "A configuration for this provider already exists."


def test_provider_list_and_delete_enforce_ownership(client, db_session):
    alice = make_user(db_session, username="alice")
    bob = make_user(db_session, username="bob")
    from app.models.ai_provider import AIProvider

    alice_provider = AIProvider(
        user_id=alice.id,
        provider=AIProviderName.LOCAL,
        model="llama-3.3-70b",
    )
    bob_provider = AIProvider(
        user_id=bob.id,
        provider=AIProviderName.OPENAI,
        model="gpt-5",
    )
    db_session.add_all([alice_provider, bob_provider])
    db_session.commit()
    headers = _login(client, "alice")

    listed = client.get("/api/v1/ai/providers", headers=headers)
    forbidden = client.delete(
        f"/api/v1/ai/providers/{bob_provider.id}", headers=headers
    )
    deleted = client.delete(
        f"/api/v1/ai/providers/{alice_provider.id}", headers=headers
    )
    empty = client.get("/api/v1/ai/providers", headers=headers)

    assert listed.status_code == 200
    assert [item["provider"] for item in listed.json()] == ["local"]
    assert forbidden.status_code == 404
    assert deleted.status_code == 204
    assert empty.json() == []


def test_provider_validation_rejects_invalid_values(client):
    _, headers = _register(client)

    invalid_provider = client.post(
        "/api/v1/ai/providers",
        json={"provider": "unknown-vendor", "model": "some-model"},
        headers=headers,
    )
    blank_model = client.post(
        "/api/v1/ai/providers",
        json={"provider": "openai", "model": "   "},
        headers=headers,
    )
    extra_field = client.post(
        "/api/v1/ai/providers",
        json={"provider": "openai", "model": "gpt-5", "admin": True},
        headers=headers,
    )

    assert invalid_provider.status_code == 422
    assert blank_model.status_code == 422
    assert extra_field.status_code == 422


def test_provider_endpoints_require_authentication(client):
    assert client.get("/api/v1/ai/providers").status_code == 401
    assert client.post(
        "/api/v1/ai/providers",
        json={"provider": "openai", "model": "gpt-5"},
    ).status_code == 401
    assert client.delete(
        f"/api/v1/ai/providers/{uuid.uuid4()}"
    ).status_code == 401


def _register(client):
    response = client.post(
        "/api/v1/auth/register",
        json={
            "username": "alice",
            "email": "alice@example.com",
            "password": "Str0ng!Passw0rd",
        },
    )
    assert response.status_code == 201, response.text
    body = response.json()
    return body, {"Authorization": f"Bearer {body['access_token']}"}
