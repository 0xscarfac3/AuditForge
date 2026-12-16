"""Report metadata access tests.

Internal file paths must never reach API clients. Report generation is not
implemented in this phase.
"""

from __future__ import annotations

import uuid

from app.models.enums import ReportStatus
from tests.helpers import make_report, make_scan, make_user


def _login(client, username: str) -> dict[str, str]:
    response = client.post(
        "/api/v1/auth/login",
        json={"email": f"{username}@example.com", "password": "Str0ng!Passw0rd"},
    )
    assert response.status_code == 200, response.text
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


def _seed_report(db_session, username: str, **overrides):
    user = make_user(db_session, username=username)
    scan = make_scan(db_session, user)
    report = make_report(db_session, user=user, scan=scan, **overrides)
    return user, scan, report


def test_list_reports_returns_only_owned_metadata_without_file_paths(client, db_session):
    _, _, own = _seed_report(db_session, "alice")
    _seed_report(db_session, "bob")
    headers = _login(client, "alice")

    response = client.get("/api/v1/reports", headers=headers)

    assert response.status_code == 200
    body = response.json()
    assert len(body) == 1
    assert body[0]["id"] == str(own.id)
    assert body[0]["status"] == "ready"
    assert body[0]["file_available"] is True
    assert "file_path" not in body[0]
    assert "secret-path" not in response.text


def test_get_report_omits_internal_path_and_enforces_ownership(client, db_session):
    _, _, own = _seed_report(db_session, "alice")
    _, _, other = _seed_report(db_session, "bob")
    headers = _login(client, "alice")

    fetched = client.get(f"/api/v1/reports/{own.id}", headers=headers)
    forbidden = client.get(f"/api/v1/reports/{other.id}", headers=headers)
    missing = client.get(f"/api/v1/reports/{uuid.uuid4()}", headers=headers)

    assert fetched.status_code == 200
    assert "file_path" not in fetched.json()
    assert fetched.headers.get("content-disposition") is None
    assert forbidden.status_code == 404
    assert forbidden.json()["detail"] == "That report could not be found."
    assert missing.status_code == 404


def test_pending_report_is_not_available(client, db_session):
    _, _, report = _seed_report(
        db_session, "alice", status=ReportStatus.PENDING, file_path=None
    )
    headers = _login(client, "alice")

    response = client.get(f"/api/v1/reports/{report.id}", headers=headers)

    assert response.status_code == 200
    assert response.json()["file_available"] is False
    assert response.json()["generated_at"] is None


def test_report_endpoints_require_authentication(client):
    random_id = uuid.uuid4()
    assert client.get("/api/v1/reports").status_code == 401
    assert client.get(f"/api/v1/reports/{random_id}").status_code == 401


def test_report_generation_is_explicitly_not_implemented(client):
    _, headers = _register(client)

    create = client.post(
        "/api/v1/reports",
        json={"name": "Quarterly", "scanId": "ignored"},
        headers=headers,
    )
    preview = client.get(f"/api/v1/reports/{uuid.uuid4()}/preview", headers=headers)
    regenerate = client.post(
        f"/api/v1/reports/{uuid.uuid4()}/regenerate", headers=headers
    )

    for response in (create, preview, regenerate):
        assert response.status_code == 501
        assert "not implemented" in response.json()["detail"].lower()


def test_report_generation_requires_authentication(client):
    assert client.post("/api/v1/reports").status_code == 401
    assert client.post(f"/api/v1/reports/{uuid.uuid4()}/regenerate").status_code == 401
    assert client.get(f"/api/v1/reports/{uuid.uuid4()}/preview").status_code == 401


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
