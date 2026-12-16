"""Scan application services.

Creating a scan only records the authorized target and a pending status. No
crawler, scanner, or network traffic is started in this phase.
"""

from __future__ import annotations

import uuid

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.exceptions import NotFoundError
from app.models.enums import ScanStatus
from app.models.scan import Scan
from app.models.user import User
from app.schemas.scan import ScanCreate


def create_scan(db: Session, user: User, payload: ScanCreate) -> Scan:
    scan = Scan(
        user_id=user.id,
        name=payload.name,
        target_url=str(payload.target_url),
        status=ScanStatus.PENDING,
    )
    db.add(scan)
    db.commit()
    db.refresh(scan)
    return scan


def list_scans(
    db: Session,
    user: User,
    *,
    status: ScanStatus | None = None,
    limit: int = 50,
    offset: int = 0,
) -> list[Scan]:
    statement = select(Scan).where(Scan.user_id == user.id)
    if status is not None:
        statement = statement.where(Scan.status == status)
    statement = (
        statement.order_by(Scan.created_at.desc(), Scan.id.desc()).limit(limit).offset(offset)
    )
    return list(db.scalars(statement).all())


def get_scan(db: Session, user: User, scan_id: uuid.UUID) -> Scan:
    scan = db.scalar(select(Scan).where(Scan.id == scan_id, Scan.user_id == user.id))
    if scan is None:
        # Return 404 rather than 403 so resource existence is not disclosed.
        raise NotFoundError("That scan could not be found.")
    return scan


def delete_scan(db: Session, user: User, scan_id: uuid.UUID) -> None:
    scan = get_scan(db, user, scan_id)
    db.delete(scan)
    db.commit()
