"""Shared test helpers and ORM factories."""

from __future__ import annotations

import uuid
from datetime import UTC, datetime, timedelta

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.models.enums import (
    Confidence,
    ReportStatus,
    ScanStatus,
    Severity,
    VulnerabilityStatus,
)
from app.models.report import Report
from app.models.scan import Scan
from app.models.user import User
from app.models.vulnerability import Vulnerability

DEFAULT_PASSWORD = "Str0ng!Passw0rd"


def register_user(
    client: TestClient,
    *,
    username: str = "alice",
    email: str | None = None,
    password: str = DEFAULT_PASSWORD,
) -> tuple[dict, dict[str, str]]:
    response = client.post(
        "/api/v1/auth/register",
        json={
            "username": username,
            "email": email or f"{username}@example.com",
            "password": password,
        },
    )
    assert response.status_code == 201, response.text
    body = response.json()
    return body, {"Authorization": f"Bearer {body['access_token']}"}


def create_scan(
    client: TestClient,
    headers: dict[str, str],
    *,
    name: str = "Production web app",
    target_url: str = "https://app.example.com",
) -> dict:
    response = client.post(
        "/api/v1/scans",
        json={"name": name, "targetUrl": target_url},
        headers=headers,
    )
    assert response.status_code == 201, response.text
    return response.json()


def make_user(
    db: Session,
    *,
    username: str,
    email: str | None = None,
    password: str = DEFAULT_PASSWORD,
    is_active: bool = True,
) -> User:
    user = User(
        username=username,
        email=email or f"{username}@example.com",
        hashed_password=hash_password(password),
        is_active=is_active,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def make_scan(
    db: Session,
    user: User,
    *,
    name: str = "Seeded scan",
    target_url: str = "https://app.example.com",
    status: ScanStatus = ScanStatus.COMPLETED,
    started_at: datetime | None = None,
) -> Scan:
    scan = Scan(
        user_id=user.id,
        name=name,
        target_url=target_url,
        status=status,
        started_at=started_at
        or (datetime.now(UTC) - timedelta(minutes=10) if status != ScanStatus.PENDING else None),
        completed_at=(
            datetime.now(UTC) - timedelta(minutes=2)
            if status in {ScanStatus.COMPLETED, ScanStatus.FAILED}
            else None
        ),
    )
    db.add(scan)
    db.commit()
    db.refresh(scan)
    return scan


def make_vulnerability(
    db: Session,
    *,
    user: User,
    scan: Scan,
    title: str = "SQL injection in product search",
    severity: Severity = Severity.HIGH,
    status: VulnerabilityStatus = VulnerabilityStatus.OPEN,
    vulnerability_type: str = "sql_injection",
    evidence: str | None = "GET /search?q=test%27 HTTP/1.1",
) -> Vulnerability:
    vulnerability = Vulnerability(
        scan_id=scan.id,
        user_id=user.id,
        title=title,
        vulnerability_type=vulnerability_type,
        severity=severity,
        confidence=Confidence.HIGH,
        affected_url=f"{scan.target_url}/search?q=test",
        description="Scanner observed a database error after an unescaped quote.",
        evidence=evidence,
        impact="An attacker could read or modify database records.",
        remediation="Use parameterized queries and add regression tests.",
        status=status,
    )
    db.add(vulnerability)
    db.commit()
    db.refresh(vulnerability)
    return vulnerability


def make_report(
    db: Session,
    *,
    user: User,
    scan: Scan,
    name: str = "Security assessment",
    file_path: str | None = "/srv/auditforge/reports/secret-path.pdf",
    status: ReportStatus = ReportStatus.READY,
) -> Report:
    report = Report(
        user_id=user.id,
        scan_id=scan.id,
        name=name,
        file_path=file_path,
        status=status,
        generated_at=datetime.now(UTC) if status == ReportStatus.READY else None,
    )
    db.add(report)
    db.commit()
    db.refresh(report)
    return report


def random_uuid() -> uuid.UUID:
    return uuid.uuid4()
