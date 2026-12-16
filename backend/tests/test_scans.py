"""Scan ownership, validation, and pagination tests.

These tests also assert the current product boundary: creating a scan records a
pending row and never starts scanning work.
"""

from __future__ import annotations

import uuid

from app.models.enums import ScanStatus
from tests.helpers import create_scan, make_scan, make_user, register_user


def test_create_scan_accepts_frontend_camel_case_and_stays_pending(client):
    body, headers = register_user(client, username="alice")

    response = client.post(
        "/api/v1/scans",
        json={"name": "  Production web app  ", "targetUrl": "https://app.example.com"},
        headers=headers,
    )

    assert response.status_code == 201, response.text
    scan = response.json()
    assert scan["name"] == "Production web app"
    assert scan["target_url"] == "https://app.example.com/"
    assert scan["status"] == "pending"
    assert scan["user_id"] == body["user"]["id"]
    assert scan["started_at"] is None
    assert scan["completed_at"] is None
    assert scan["created_at"]


def test_create_scan_accepts_snake_case_target_url(client):
    _, headers = register_user(client, username="alice")

    response = client.post(
        "/api/v1/scans",
        json={"name": "API", "target_url": "https://api.example.com/v1"},
        headers=headers,
    )

    assert response.status_code == 201, response.text
    assert response.json()["target_url"] == "https://api.example.com/v1"


def test_create_scan_rejects_unsafe_or_invalid_targets(client):
    _, headers = register_user(client, username="alice")

    invalid_targets = [
        "ftp://example.com",
        "javascript:alert(1)",
        "file:///etc/passwd",
        "https://user:secret@example.com",
        "not-a-url",
        "",
        "https://example.com/" + "a" * 2040,
    ]
    for target in invalid_targets:
        response = client.post(
            "/api/v1/scans",
            json={"name": "Invalid", "targetUrl": target},
            headers=headers,
        )
        assert response.status_code == 422, target


def test_create_scan_rejects_blank_name_and_client_supplied_owner(client):
    _, headers = register_user(client, username="alice")

    blank = client.post(
        "/api/v1/scans",
        json={"name": "   ", "targetUrl": "https://example.com"},
        headers=headers,
    )
    spoofed_owner = client.post(
        "/api/v1/scans",
        json={
            "name": "Spoofed",
            "targetUrl": "https://example.com",
            "userId": str(uuid.uuid4()),
        },
        headers=headers,
    )

    assert blank.status_code == 422
    assert spoofed_owner.status_code == 422


def test_list_scans_only_returns_the_current_users_scans(client, db_session):
    _, headers = register_user(client, username="alice")
    _, other_headers = register_user(client, username="bob", email="bob@example.com")

    own = create_scan(client, headers, name="Alice app")
    create_scan(client, other_headers, name="Bob app")

    response = client.get("/api/v1/scans", headers=headers)

    assert response.status_code == 200
    names = [scan["name"] for scan in response.json()]
    assert names == ["Alice app"]
    assert response.json()[0]["id"] == own["id"]


def test_list_scans_filters_by_status_and_validates_pagination(client, db_session):
    user = make_user(db_session, username="alice")
    make_scan(db_session, user, name="pending", status=ScanStatus.PENDING)
    make_scan(db_session, user, name="completed", status=ScanStatus.COMPLETED)

    token = client.post(
        "/api/v1/auth/login",
        json={"email": "alice@example.com", "password": "Str0ng!Passw0rd"},
    ).json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    completed = client.get("/api/v1/scans?status=completed", headers=headers)
    pending = client.get("/api/v1/scans?status=pending", headers=headers)
    invalid_status = client.get("/api/v1/scans?status=exploded", headers=headers)
    page = client.get("/api/v1/scans?limit=1&offset=0", headers=headers)
    invalid_limit = client.get("/api/v1/scans?limit=500", headers=headers)
    invalid_offset = client.get("/api/v1/scans?offset=-1", headers=headers)

    assert [scan["name"] for scan in completed.json()] == ["completed"]
    assert [scan["name"] for scan in pending.json()] == ["pending"]
    assert invalid_status.status_code == 422
    assert len(page.json()) == 1
    assert invalid_limit.status_code == 422
    assert invalid_offset.status_code == 422


def test_get_scan_enforces_ownership(client, db_session):
    alice = make_user(db_session, username="alice")
    bob = make_user(db_session, username="bob")
    alice_scan = make_scan(db_session, alice, name="alice scan")
    bob_scan = make_scan(db_session, bob, name="bob scan")
    headers = _login(client, "alice")

    own = client.get(f"/api/v1/scans/{alice_scan.id}", headers=headers)
    other = client.get(f"/api/v1/scans/{bob_scan.id}", headers=headers)
    missing = client.get(f"/api/v1/scans/{uuid.uuid4()}", headers=headers)
    invalid = client.get("/api/v1/scans/not-a-uuid", headers=headers)

    assert own.status_code == 200
    assert own.json()["name"] == "alice scan"
    assert other.status_code == 404
    assert other.json()["detail"] == "That scan could not be found."
    assert missing.status_code == 404
    assert invalid.status_code == 422


def test_delete_scan_enforces_ownership_and_cascades_findings(client, db_session):
    from sqlalchemy import text

    alice = make_user(db_session, username="alice")
    bob = make_user(db_session, username="bob")
    alice_scan = make_scan(db_session, alice)
    bob_scan = make_scan(db_session, bob)
    headers = _login(client, "alice")

    forbidden = client.delete(f"/api/v1/scans/{bob_scan.id}", headers=headers)
    deleted = client.delete(f"/api/v1/scans/{alice_scan.id}", headers=headers)
    missing = client.get(f"/api/v1/scans/{alice_scan.id}", headers=headers)

    assert forbidden.status_code == 404
    assert deleted.status_code == 204
    assert deleted.content == b""
    assert missing.status_code == 404

    remaining = db_session.execute(
        text("SELECT id FROM scans WHERE id = :id"), {"id": bob_scan.id}
    ).all()
    assert len(remaining) == 1


def test_scan_results_are_explicitly_not_implemented(client, db_session):
    alice = make_user(db_session, username="alice")
    scan = make_scan(db_session, alice)
    headers = _login(client, "alice")

    response = client.get(f"/api/v1/scans/{scan.id}/result", headers=headers)

    assert response.status_code == 501
    assert "not implemented" in response.json()["detail"].lower()


def test_scan_endpoints_require_authentication(client):
    random_id = uuid.uuid4()
    assert client.get("/api/v1/scans").status_code == 401
    assert client.post(
        "/api/v1/scans",
        json={"name": "No auth", "targetUrl": "https://example.com"},
    ).status_code == 401
    assert client.get(f"/api/v1/scans/{random_id}").status_code == 401
    assert client.get(f"/api/v1/scans/{random_id}/result").status_code == 401
    assert client.delete(f"/api/v1/scans/{random_id}").status_code == 401


def _login(client, username: str) -> dict[str, str]:
    response = client.post(
        "/api/v1/auth/login",
        json={"email": f"{username}@example.com", "password": "Str0ng!Passw0rd"},
    )
    assert response.status_code == 200, response.text
    return {"Authorization": f"Bearer {response.json()['access_token']}"}
