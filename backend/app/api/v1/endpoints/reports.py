"""Report metadata endpoints.

Report generation and PDF rendering are not implemented in this phase. Reads
return stored metadata only; generation-shaped calls fail with 501 so a client
can never mistake a placeholder for a generated report.
"""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Query

from app.api.deps import CurrentUser, DbSession
from app.core.exceptions import FeatureNotImplementedError
from app.models.report import Report
from app.schemas.report import ReportRead
from app.services.report_service import get_report, list_reports

router = APIRouter()

_NOT_IMPLEMENTED = {
    501: {"description": "Report generation and PDF export are not implemented yet."}
}


@router.get("", response_model=list[ReportRead])
def list_all(
    current_user: CurrentUser,
    db: DbSession,
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
) -> list[Report]:
    return list_reports(db, current_user, limit=limit, offset=offset)


@router.post("", responses=_NOT_IMPLEMENTED)
def create(current_user: CurrentUser) -> None:
    raise FeatureNotImplementedError(
        "Report generation and PDF export are not implemented yet."
    )


@router.get("/{report_id}", response_model=ReportRead)
def get_one(report_id: uuid.UUID, current_user: CurrentUser, db: DbSession) -> Report:
    return get_report(db, current_user, report_id)


@router.get("/{report_id}/preview", responses=_NOT_IMPLEMENTED)
def preview(report_id: uuid.UUID, current_user: CurrentUser) -> None:
    _ = (report_id, current_user)
    raise FeatureNotImplementedError(
        "Report previews and PDF export are not implemented yet."
    )


@router.post("/{report_id}/regenerate", responses=_NOT_IMPLEMENTED)
def regenerate(report_id: uuid.UUID, current_user: CurrentUser) -> None:
    _ = (report_id, current_user)
    raise FeatureNotImplementedError(
        "Report generation and PDF export are not implemented yet."
    )

