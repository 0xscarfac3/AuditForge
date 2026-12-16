"""Scan endpoints.

POST creates a pending scan record only. It does not start a scanner, crawl the
target, or send network traffic. Result retrieval returns 501 for the same
reason.
"""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Query, Response, status

from app.api.deps import CurrentUser, DbSession
from app.core.exceptions import FeatureNotImplementedError
from app.models.enums import ScanStatus
from app.models.scan import Scan
from app.schemas.scan import ScanCreate, ScanRead
from app.services.scan_service import create_scan, delete_scan, get_scan, list_scans

router = APIRouter()

_SCAN_NOT_IMPLEMENTED = {
    501: {"description": "Scan execution and result collection are not implemented yet."}
}


@router.post("", response_model=ScanRead, status_code=status.HTTP_201_CREATED)
def create(payload: ScanCreate, current_user: CurrentUser, db: DbSession) -> Scan:
    return create_scan(db, current_user, payload)


@router.get("", response_model=list[ScanRead])
def list_all(
    current_user: CurrentUser,
    db: DbSession,
    scan_status: ScanStatus | None = Query(default=None, alias="status"),
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
) -> list[Scan]:
    return list_scans(
        db,
        current_user,
        status=scan_status,
        limit=limit,
        offset=offset,
    )


@router.get("/{scan_id}", response_model=ScanRead)
def get_one(scan_id: uuid.UUID, current_user: CurrentUser, db: DbSession) -> Scan:
    return get_scan(db, current_user, scan_id)


@router.get("/{scan_id}/result", responses=_SCAN_NOT_IMPLEMENTED)
def get_result(scan_id: uuid.UUID, current_user: CurrentUser) -> None:
    _ = (scan_id, current_user)
    raise FeatureNotImplementedError(
        "Scan execution and result collection are not implemented yet."
    )


@router.delete("/{scan_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove(scan_id: uuid.UUID, current_user: CurrentUser, db: DbSession) -> Response:
    delete_scan(db, current_user, scan_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)

