"""Health, OpenAPI, documentation, and CORS behavior."""

from __future__ import annotations

from sqlalchemy.exc import OperationalError

from app.db.session import get_db
from app.main import app


class _BrokenSession:
    def execute(self, *_args, **_kwargs):
        raise OperationalError("SELECT 1", {}, RuntimeError("database is down"))


def test_health_ok(client):
    response = client.get("/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok", "database": "ok"}


def test_health_reports_degraded_without_leaking_internals(client):
    app.dependency_overrides[get_db] = lambda: _BrokenSession()

    response = client.get("/health")

    assert response.status_code == 503
    assert response.json() == {"status": "degraded", "database": "unavailable"}
    body = response.text.lower()
    assert "postgres" not in body
    assert "traceback" not in body
    assert "socket" not in body


def test_openapi_schema_lists_versioned_endpoints_and_bearer_auth(client):
    response = client.get("/openapi.json")

    assert response.status_code == 200
    schema = response.json()
    assert schema["info"]["title"] == "AuditForge API"

    security_schemes = schema["components"]["securitySchemes"]
    assert security_schemes["HTTPBearer"]["type"] == "http"
    assert security_schemes["HTTPBearer"]["scheme"] == "bearer"

    paths = set(schema["paths"])
    expected = {
        "/health",
        "/api/v1/auth/register",
        "/api/v1/auth/login",
        "/api/v1/auth/me",
        "/api/v1/users/me",
        "/api/v1/scans",
        "/api/v1/scans/{scan_id}",
        "/api/v1/scans/{scan_id}/result",
        "/api/v1/vulnerabilities",
        "/api/v1/vulnerabilities/{vulnerability_id}",
        "/api/v1/vulnerabilities/{vulnerability_id}/analysis",
        "/api/v1/reports",
        "/api/v1/reports/{report_id}",
        "/api/v1/reports/{report_id}/preview",
        "/api/v1/reports/{report_id}/regenerate",
        "/api/v1/ai/providers",
        "/api/v1/ai/providers/{provider_id}",
    }
    assert expected <= paths
    # No production endpoint may silently live outside the versioned prefix.
    assert {path for path in paths if path.startswith("/api/")} == {path for path in expected if path.startswith("/api/")}


def test_docs_are_served(client):
    response = client.get("/docs")

    assert response.status_code == 200
    assert "text/html" in response.headers["content-type"]
    assert "swagger" in response.text.lower()


def test_cors_allows_the_configured_frontend_origin(client):
    response = client.get("/health", headers={"Origin": "http://localhost:5173"})

    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == "http://localhost:5173"


def test_cors_rejects_unlisted_origins(client):
    response = client.get("/health", headers={"Origin": "https://evil.example"})

    assert response.status_code == 200
    assert "access-control-allow-origin" not in response.headers


def test_cors_preflight_allows_authorization_header(client):
    response = client.options(
        "/api/v1/scans",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "authorization, content-type",
        },
    )

    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == "http://localhost:5173"
    allowed_headers = response.headers["access-control-allow-headers"].lower()
    assert "authorization" in allowed_headers
    assert "content-type" in allowed_headers
