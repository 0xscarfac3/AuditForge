"""Report metadata model.

``file_path`` is internal storage metadata and is never returned by the public
API. PDF/report generation is not implemented at this stage.
"""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import DateTime, ForeignKey, Index, String, text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base
from app.models.enums import ReportStatus, enum_column

if TYPE_CHECKING:
    from app.models.scan import Scan
    from app.models.user import User


class Report(Base):
    __tablename__ = "reports"
    __table_args__ = (
        Index("ix_reports_user_id_generated_at", "user_id", "generated_at"),
        Index("ix_reports_scan_id", "scan_id"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
    )
    scan_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("scans.id", ondelete="CASCADE"),
        nullable=False,
    )
    name: Mapped[str] = mapped_column(String(160), nullable=False)
    file_path: Mapped[str | None] = mapped_column(String(1024), nullable=True)
    status: Mapped[ReportStatus] = mapped_column(
        enum_column(ReportStatus, name="report_status", length=20),
        nullable=False,
        default=ReportStatus.PENDING,
        server_default=ReportStatus.PENDING.value,
    )
    generated_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    user: Mapped["User"] = relationship(back_populates="reports")
    scan: Mapped["Scan"] = relationship(back_populates="reports")

    @property
    def file_available(self) -> bool:
        return self.file_path is not None

    def __repr__(self) -> str:  # pragma: no cover - debugging aid
        return f"<Report id={self.id!s} status={self.status!s}>"
