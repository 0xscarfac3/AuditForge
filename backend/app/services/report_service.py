"""Report read services.

Report generation and PDF rendering are not implemented; these services only
expose safe metadata for the current user's report records.
"""

from __future__ import annotations

import uuid

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.exceptions import NotFoundError
from app.models.report import Report
from app.models.user import User


def list_reports(
    db: Session,
    user: User,
    *,
    limit: int = 50,
    offset: int = 0,
) -> list[Report]:
    statement = (
        select(Report)
        .where(Report.user_id == user.id)
        .order_by(Report.generated_at.desc().nullslast(), Report.id.desc())
        .limit(limit)
        .offset(offset)
    )
    return list(db.scalars(statement).all())


def get_report(db: Session, user: User, report_id: uuid.UUID) -> Report:
    report = db.scalar(select(Report).where(Report.id == report_id, Report.user_id == user.id))
    if report is None:
        raise NotFoundError("That report could not be found.")
    return report
