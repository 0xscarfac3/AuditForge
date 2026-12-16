"""Database-level integrity checks for constraints and cascades.

The API validates input first, so these tests intentionally bypass services
where possible to prove PostgreSQL itself enforces the invariants.
"""

from __future__ import annotations

import uuid

import pytest
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError

from app.models.ai_provider import AIProvider
from app.models.enums import AIProviderName, ReportStatus, ScanStatus, Severity
from app.models.user import User
from tests.helpers import make_report, make_scan, make_user, make_vulnerability


def test_database_rejects_duplicate_username_and_email(db_session):
    make_user(db_session, username="alice", email="alice@example.com")

    db_session.add(
        User(username="alice", email="other@example.com", hashed_password="not-a-real-hash")
    )
    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()

    db_session.add(
        User(username="other", email="alice@example.com", hashed_password="not-a-real-hash")
    )
    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()


def test_database_rejects_invalid_enum_values(db_session):
    user = make_user(db_session, username="alice")
    scan = make_scan(db_session, user)
    vulnerability = make_vulnerability(db_session, user=user, scan=scan)
    report = make_report(db_session, user=user, scan=scan)

    invalid_updates = [
        ("UPDATE scans SET status = 'exploded' WHERE id = :id", {"id": scan.id}),
        (
            "UPDATE vulnerabilities SET severity = 'catastrophic' WHERE id = :id",
            {"id": vulnerability.id},
        ),
        (
            "UPDATE reports SET status = 'delivered' WHERE id = :id",
            {"id": report.id},
        ),
    ]

    for statement, params in invalid_updates:
        with pytest.raises(IntegrityError):
            db_session.execute(text(statement), params)
            db_session.commit()
        db_session.rollback()


def test_database_rejects_duplicate_ai_provider_per_user(db_session):
    user = make_user(db_session, username="alice")
    db_session.add_all(
        [
            AIProvider(user_id=user.id, provider=AIProviderName.OPENAI, model="gpt-5"),
            AIProvider(user_id=user.id, provider=AIProviderName.OPENAI, model="gpt-5-mini"),
        ]
    )

    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()


def test_database_rejects_scan_for_unknown_user(db_session):
    with pytest.raises(IntegrityError):
        db_session.execute(
            text(
                "INSERT INTO scans (user_id, name, target_url, status) "
                "VALUES (:user_id, 'orphan', 'https://example.com', 'pending')"
            ),
            {"user_id": uuid.uuid4()},
        )
        db_session.commit()
    db_session.rollback()


def test_database_rejects_null_required_columns(db_session):
    with pytest.raises(IntegrityError):
        db_session.execute(
            text(
                "INSERT INTO users (username, email, hashed_password) "
                "VALUES (NULL, 'null@example.com', 'hash')"
            )
        )
        db_session.commit()
    db_session.rollback()


def test_deleting_a_user_cascades_all_owned_rows(db_session):
    user = make_user(db_session, username="alice")
    scan = make_scan(db_session, user)
    make_vulnerability(db_session, user=user, scan=scan)
    make_report(db_session, user=user, scan=scan)
    db_session.add(
        AIProvider(user_id=user.id, provider=AIProviderName.LOCAL, model="llama")
    )
    db_session.commit()

    db_session.execute(text("DELETE FROM users WHERE id = :id"), {"id": user.id})
    db_session.commit()

    for table in ("users", "scans", "vulnerabilities", "reports", "ai_providers"):
        count = db_session.execute(text(f"SELECT COUNT(*) FROM {table}")).scalar_one()
        assert count == 0, table


def test_deleting_a_scan_cascades_findings_and_reports(db_session):
    user = make_user(db_session, username="alice")
    scan = make_scan(db_session, user)
    make_vulnerability(db_session, user=user, scan=scan)
    make_report(db_session, user=user, scan=scan)

    db_session.execute(text("DELETE FROM scans WHERE id = :id"), {"id": scan.id})
    db_session.commit()

    assert db_session.execute(text("SELECT COUNT(*) FROM vulnerabilities")).scalar_one() == 0
    assert db_session.execute(text("SELECT COUNT(*) FROM reports")).scalar_one() == 0
    assert db_session.execute(text("SELECT COUNT(*) FROM users")).scalar_one() == 1


def test_default_statuses_are_defined_in_the_database(db_session):
    user = make_user(db_session, username="alice")
    scan = make_scan(db_session, user, status=ScanStatus.PENDING)

    report = make_report(
        db_session,
        user=user,
        scan=scan,
        status=ReportStatus.PENDING,
        file_path=None,
    )

    assert scan.status == ScanStatus.PENDING
    assert report.status == ReportStatus.PENDING
    assert report.generated_at is None
    assert (
        db_session.execute(
            text("SELECT status FROM scans WHERE id = :id"), {"id": scan.id}
        ).scalar_one()
        == "pending"
    )
    assert Severity.HIGH.value == "high"
