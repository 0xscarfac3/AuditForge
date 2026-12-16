"""Consistent, non-leaking API error responses."""

from __future__ import annotations

import uuid

from tests.helpers import register_user


def test_validation_errors_have_a_stable_shape_without_echoing_input(client):
    _, headers = register_user(client, username="alice")

    response = client.post(
        "/api/v1/scans",
        json={"name": "Bad target", "targetUrl": "javascript:alert('xss')"},
        headers=headers,
    )

    assert response.status_code == 422
    body = response.json()
    assert body["detail"] == "Request validation failed."
    assert isinstance(body["errors"], list) and body["errors"]
    assert set(body["errors"][0]) == {"loc", "msg", "type"}
    assert "javascript" not in response.text.lower()


def test_invalid_path_parameters_return_validation_errors(client):
    _, headers = register_user(client, username="alice")

    response = client.get("/api/v1/scans/not-a-uuid", headers=headers)

    assert response.status_code == 422
    assert response.json()["detail"] == "Request validation failed."
    assert any("scan_id" in error["loc"] for error in response.json()["errors"])


def test_not_found_errors_are_generic_and_client_safe(client):
    _, headers = register_user(client, username="alice")

    response = client.get(f"/api/v1/scans/{uuid.uuid4()}", headers=headers)

    assert response.status_code == 404
    assert response.json() == {"detail": "That scan could not be found."}
    assert "select" not in response.text.lower()
    assert "traceback" not in response.text.lower()


def test_unauthenticated_errors_include_www_authenticate(client):
    response = client.get("/api/v1/scans")

    assert response.status_code == 401
    assert response.headers["www-authenticate"] == "Bearer"
    assert response.json() == {"detail": "Not authenticated."}


def test_unexpected_errors_return_500_without_internal_details(client, monkeypatch):
    _, headers = register_user(client, username="alice")

    def explode(*_args, **_kwargs):
        raise RuntimeError("SECRET internal stack detail")

    monkeypatch.setattr("app.api.v1.endpoints.scans.list_scans", explode)

    response = client.get("/api/v1/scans", headers=headers)

    assert response.status_code == 500
    assert response.json() == {"detail": "An internal server error occurred."}
    assert "SECRET" not in response.text
    assert "RuntimeError" not in response.text


def test_unknown_routes_return_fastapi_default_404(client):
    response = client.get("/api/v1/does-not-exist")

    assert response.status_code == 404
    assert response.json() == {"detail": "Not Found"}
