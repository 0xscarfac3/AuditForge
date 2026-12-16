"""Vulnerability read access, filtering, and ownership tests."""

from __future__ import annotations

import uuid

from app.models.enums import Severity, VulnerabilityStatus
from tests.helpers import make_scan, make_user, make_vulnerability


def _login(client, username: str) -> dict[str, str]:
    response = client.post(
        "/api/v1/auth/login",
        json={"email": f"{username}@example.com", "password": "Str0ng!Passw0rd"},
    )
    assert response.status_code == 200, response.text
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


def _seed_vulnerability(db_session, username: str, **overrides):
    user = make_user(db_session, username=username)
    scan = make_scan(db_session, user)
    vulnerability = make_vulnerability(db_session, user=user, scan=scan, **overrides)
    return user, scan, vulnerability


def test_list_vulnerabilities_returns_only_owned_findings(client, db_session):
    _, _, own = _seed_vulnerability(db_session, "alice", title="Alice finding")
    _seed_vulnerability(db_session, "bob", title="Bob finding")
    headers = _login(client, "alice")

    response = client.get("/api/v1/vulnerabilities", headers=headers)

    assert response.status_code == 200
    body = response.json()
    assert len(body) == 1
    assert body[0]["id"] == str(own.id)
    assert body[0]["title"] == "Alice finding"
    assert body[0]["severity"] == "high"
    assert body[0]["confidence"] == "high"
    assert body[0]["status"] == "open"
    # Scanner evidence is exposed; AI-generated fields do not exist yet.
    assert body[0]["evidence"].startswith("GET /search")
    assert "ai_explanation" not in response.text


def test_filter_vulnerabilities_by_scan_severity_and_status(client, db_session):
    alice, scan, _ = _seed_vulnerability(db_session, "alice")
    other_scan = make_scan(db_session, alice, name="second")
    make_vulnerability(
        db_session,
        user=alice,
        scan=other_scan,
        title="Low issue",
        severity=Severity.LOW,
        status=VulnerabilityStatus.RESOLVED,
    )
    headers = _login(client, "alice")

    by_scan = client.get(
        f"/api/v1/vulnerabilities?scan_id={other_scan.id}", headers=headers
    )
    by_severity = client.get("/api/v1/vulnerabilities?severity=high", headers=headers)
    by_status = client.get(
        "/api/v1/vulnerabilities?status=resolved", headers=headers
    )
    invalid_severity = client.get(
        "/api/v1/vulnerabilities?severity=catastrophic", headers=headers
    )
    invalid_scan = client.get(
        "/api/v1/vulnerabilities?scan_id=not-a-uuid", headers=headers
    )

    assert [item["title"] for item in by_scan.json()] == ["Low issue"]
    assert [item["title"] for item in by_severity.json()] == [
        "SQL injection in product search"
    ]
    assert [item["title"] for item in by_status.json()] == ["Low issue"]
    assert invalid_severity.status_code == 422
    assert invalid_scan.status_code == 422


def test_filtering_by_another_users_scan_id_returns_nothing(client, db_session):
    _seed_vulnerability(db_session, "alice")
    bob_user = make_user(db_session, username="bob")
    bob_scan = make_scan(db_session, bob_user)
    headers = _login(client, "alice")

    response = client.get(
        f"/api/v1/vulnerabilities?scan_id={bob_scan.id}", headers=headers
    )

    assert response.status_code == 200
    assert response.json() == []


def test_get_vulnerability_enforces_ownership(client, db_session):
    _, _, own = _seed_vulnerability(db_session, "alice")
    _, _, other = _seed_vulnerability(db_session, "bob")
    headers = _login(client, "alice")

    fetched = client.get(f"/api/v1/vulnerabilities/{own.id}", headers=headers)
    forbidden = client.get(f"/api/v1/vulnerabilities/{other.id}", headers=headers)
    missing = client.get(
        f"/api/v1/vulnerabilities/{uuid.uuid4()}", headers=headers
    )

    assert fetched.status_code == 200
    assert fetched.json()["id"] == str(own.id)
    assert forbidden.status_code == 404
    assert forbidden.json()["detail"] == "That vulnerability could not be found."
    assert missing.status_code == 404


def test_vulnerability_endpoints_require_authentication(client):
    random_id = uuid.uuid4()
    assert client.get("/api/v1/vulnerabilities").status_code == 401
    assert client.get(f"/api/v1/vulnerabilities/{random_id}").status_code == 401
    assert client.get(f"/api/v1/vulnerabilities/{random_id}/analysis").status_code == 401
    assert client.post(f"/api/v1/vulnerabilities/{random_id}/analysis").status_code == 401


def test_ai_analysis_is_explicitly_not_implemented(client, db_session):
    _, _, vulnerability = _seed_vulnerability(db_session, "alice")
    headers = _login(client, "alice")

    fetched = client.get(
        f"/api/v1/vulnerabilities/{vulnerability.id}/analysis", headers=headers
    )
    generated = client.post(
        f"/api/v1/vulnerabilities/{vulnerability.id}/analysis", headers=headers
    )

    for response in (fetched, generated):
        assert response.status_code == 501
        assert response.json()["detail"] == "AI analysis is not implemented yet."


def test_vulnerability_pagination_is_bounded(client, db_session):
    alice, scan, _ = _seed_vulnerability(db_session, "alice")
    for index in range(3):
        make_vulnerability(
            db_session,
            user=alice,
            scan=scan,
            title=f"Finding {index}",
            severity=Severity.MEDIUM,
        )
    headers = _login(client, "alice")

    page = client.get("/api/v1/vulnerabilities?limit=2", headers=headers)
    too_large = client.get("/api/v1/vulnerabilities?limit=101", headers=headers)

    assert page.status_code == 200
    assert len(page.json()) == 2
    assert too_large.status_code == 422
