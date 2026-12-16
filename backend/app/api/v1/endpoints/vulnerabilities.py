"""Vulnerability endpoints.

Findings are scanner-produced records. This phase exposes reads only and never
creates or rewrites scanner evidence. AI analysis endpoints exist solely to
return 501 so clients cannot mistake generated text for scanner evidence.
"""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Query

from app.api.deps import CurrentUser, DbSession
from app.core.exceptions import FeatureNotImplementedError
from app.models.enums import Severity, VulnerabilityStatus
from app.models.vulnerability import Vulnerability
from app.schemas.vulnerability import VulnerabilityRead
from app.services.vulnerability_service import get_vulnerability, list_vulnerabilities

router = APIRouter()

_AI_NOT_IMPLEMENTED = {"501": {"description": "AI analysis is not implemented yet."}}


@router.get("", response_model=list[VulnerabilityRead])
def list_all(
    current_user: CurrentUser,
    db: DbSession,
    scan_id: uuid.UUID | None = Query(default=None),
    severity: Severity | None = Query(default=None),
    vulnerability_status: VulnerabilityStatus | None = Query(default=None, alias="status"),
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
) -> list[Vulnerability]:
    return list_vulnerabilities(
        db,
        current_user,
        scan_id=scan_id,
        severity=severity,
        status=vulnerability_status,
        limit=limit,
        offset=offset,
    )


@router.get("/{vulnerability_id}", response_model=VulnerabilityRead)
def get_one(
    vulnerability_id: uuid.UUID,
    current_user: CurrentUser,
    db: DbSession,
) -> Vulnerability:
    return get_vulnerability(db, current_user, vulnerability_id)


@router.get("/{vulnerability_id}/analysis", responses=_AI_NOT_IMPLEMENTED)
def get_analysis(vulnerability_id: uuid.UUID, current_user: CurrentUser) -> None:
    _ = (vulnerability_id, current_user)
    raise FeatureNotImplementedError("AI analysis is not implemented yet.")


@router.post("/{vulnerability_id}/analysis", responses=_AI_NOT_IMPLEMENTED)
def generate_analysis(vulnerability_id: uuid.UUID, current_user: CurrentUser) -> None:
    _ = (vulnerability_id, current_user)
    raise FeatureNotImplementedError("AI analysis is not implemented yet.")

