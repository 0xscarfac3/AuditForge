"""Report response schemas.

Internal filesystem paths are intentionally excluded from the public contract.
"""

from __future__ import annotations

import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict

from app.models.enums import ReportStatus


class ReportRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    user_id: uuid.UUID
    scan_id: uuid.UUID
    name: str
    status: ReportStatus
    generated_at: datetime | None
    file_available: bool
