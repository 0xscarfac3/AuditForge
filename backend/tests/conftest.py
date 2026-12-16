"""Test configuration with an isolated PostgreSQL database.

The suite derives ``<database>_test`` from ``DATABASE_URL`` unless
``TEST_DATABASE_URL`` is supplied. It refuses to run against a database whose
name does not contain "test", and it recreates that database using Alembic
migrations before the first test.
"""

from __future__ import annotations

import os
import re
import subprocess
import sys
from collections.abc import Generator
from dataclasses import dataclass
from pathlib import Path

import pytest
from sqlalchemy import Engine, create_engine, text
from sqlalchemy.engine import URL, make_url
from sqlalchemy.orm import Session, sessionmaker

BACKEND_DIR = Path(__file__).resolve().parents[1]
TEST_SECRET_KEY = "test-only-secret-key-0123456789abcdef0123456789abcdef"


def _local_env_value(name: str) -> str | None:
    """Read one value from the backend's local .env without importing the app.

    Settings are imported after the environment is pinned to the test
    database, so this deliberately avoids app modules (and their cached
    settings) during collection.
    """

    env_file = BACKEND_DIR / ".env"
    if not env_file.is_file():
        return None
    for raw_line in env_file.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        if key.strip() == name:
            return value.strip().strip('"').strip("'") or None
    return None


def _resolve_test_database_url() -> URL:
    configured = os.environ.get("TEST_DATABASE_URL")
    if configured:
        url = make_url(configured)
    else:
        base = os.environ.get("DATABASE_URL") or _local_env_value("DATABASE_URL")
        if not base:
            raise pytest.UsageError(
                "Set DATABASE_URL (or TEST_DATABASE_URL) to a PostgreSQL server before running tests."
            )
        base_url = make_url(base)
        if not base_url.database:
            raise pytest.UsageError("DATABASE_URL must include a database name.")
        url = base_url.set(database=f"{base_url.database}_test")

    if url.get_backend_name() != "postgresql":
        raise pytest.UsageError("Tests require PostgreSQL, not SQLite or another backend.")
    if not url.database or "test" not in url.database.lower():
        raise pytest.UsageError(
            "The test database name must contain 'test' so production data cannot be destroyed."
        )
    if not re.fullmatch(r"[A-Za-z0-9_]+", url.database):
        raise pytest.UsageError("The test database name may only contain letters, numbers, and '_'.")
    return url


TEST_DATABASE_URL = _resolve_test_database_url()

# These must be set before any application module reads settings.
os.environ["DATABASE_URL"] = str(TEST_DATABASE_URL)
os.environ["ENVIRONMENT"] = "test"
os.environ["SECRET_KEY"] = TEST_SECRET_KEY
os.environ["FRONTEND_ORIGIN"] = "http://localhost:5173"
os.environ["ACCESS_TOKEN_EXPIRE_MINUTES"] = "30"


@dataclass(frozen=True)
class TestDatabase:
    url: URL
    engine: Engine
    session_factory: sessionmaker[Session]


def _admin_url(test_url: URL) -> URL:
    return test_url.set(database="postgres")


def _recreate_database(test_url: URL) -> None:
    admin_engine = create_engine(
        _admin_url(test_url),
        isolation_level="AUTOCOMMIT",
        pool_pre_ping=True,
    )
    database_name = test_url.database
    assert database_name is not None
    try:
        with admin_engine.connect() as connection:
            connection.execute(text(f'DROP DATABASE IF EXISTS "{database_name}" WITH (FORCE)'))
            connection.execute(text(f'CREATE DATABASE "{database_name}"'))
    finally:
        admin_engine.dispose()


def _run_migrations(test_url: URL) -> None:
    env = os.environ.copy()
    env["DATABASE_URL"] = str(test_url)
    env["ENVIRONMENT"] = "test"
    env["SECRET_KEY"] = TEST_SECRET_KEY
    env["FRONTEND_ORIGIN"] = "http://localhost:5173"
    result = subprocess.run(
        [sys.executable, "-m", "alembic", "upgrade", "head"],
        cwd=BACKEND_DIR,
        env=env,
        capture_output=True,
        text=True,
        check=False,
    )
    if result.returncode != 0:
        raise RuntimeError(
            "Could not apply Alembic migrations to the test database.\n"
            f"stdout:\n{result.stdout}\nstderr:\n{result.stderr}"
        )


def _drop_database(test_url: URL) -> None:
    admin_engine = create_engine(
        _admin_url(test_url),
        isolation_level="AUTOCOMMIT",
        pool_pre_ping=True,
    )
    database_name = test_url.database
    assert database_name is not None
    try:
        with admin_engine.connect() as connection:
            connection.execute(text(f'DROP DATABASE IF EXISTS "{database_name}" WITH (FORCE)'))
    finally:
        admin_engine.dispose()


@pytest.fixture(scope="session")
def database() -> Generator[TestDatabase, None, None]:
    _recreate_database(TEST_DATABASE_URL)
    _run_migrations(TEST_DATABASE_URL)

    test_engine = create_engine(
        TEST_DATABASE_URL,
        pool_pre_ping=True,
        connect_args={"connect_timeout": 5},
    )
    factory = sessionmaker(
        bind=test_engine,
        class_=Session,
        autocommit=False,
        autoflush=False,
        expire_on_commit=False,
    )
    test_database = TestDatabase(url=TEST_DATABASE_URL, engine=test_engine, session_factory=factory)
    try:
        yield test_database
    finally:
        test_engine.dispose()
        # The application's module-level engine also points at the test URL.
        from app.db.session import engine as app_engine

        app_engine.dispose()
        _drop_database(TEST_DATABASE_URL)


@pytest.fixture(scope="session")
def app_instance(database: TestDatabase):
    from app.main import app

    return app


@pytest.fixture(autouse=True)
def clean_database(database: TestDatabase) -> Generator[None, None, None]:
    with database.engine.begin() as connection:
        connection.execute(
            text(
                "TRUNCATE TABLE reports, vulnerabilities, scans, ai_providers, users "
                "RESTART IDENTITY CASCADE"
            )
        )
    yield


@pytest.fixture
def db_session(database: TestDatabase) -> Generator[Session, None, None]:
    session = database.session_factory()
    try:
        yield session
    finally:
        session.close()


@pytest.fixture
def client(app_instance, database: TestDatabase):
    from fastapi.testclient import TestClient

    from app.db.session import get_db

    def override_get_db() -> Generator[Session, None, None]:
        session = database.session_factory()
        try:
            yield session
        finally:
            session.close()

    app_instance.dependency_overrides[get_db] = override_get_db
    with TestClient(app_instance, raise_server_exceptions=False) as test_client:
        yield test_client
    app_instance.dependency_overrides.clear()
