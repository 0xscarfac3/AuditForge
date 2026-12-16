"""Version 1 API router."""

from fastapi import APIRouter

from app.api.v1.endpoints import ai, auth, reports, scans, users, vulnerabilities

router = APIRouter()
router.include_router(auth.router, prefix="/auth", tags=["auth"])
router.include_router(users.router, prefix="/users", tags=["users"])
router.include_router(scans.router, prefix="/scans", tags=["scans"])
router.include_router(vulnerabilities.router, prefix="/vulnerabilities", tags=["vulnerabilities"])
router.include_router(reports.router, prefix="/reports", tags=["reports"])
router.include_router(ai.router, prefix="/ai", tags=["ai"])
