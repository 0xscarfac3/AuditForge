"""AI provider configuration model.

Secure secret management is not implemented yet. The ``encrypted_api_key``
column is deliberately nullable and currently always remains NULL. The API
rejects submitted provider keys until a reviewed secret manager/KMS integration
exists; no custom or insecure encryption is used.
"""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import DateTime, ForeignKey, String, Text, UniqueConstraint, func, text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base
from app.models.enums import AIProviderName, enum_column

if TYPE_CHECKING:
    from app.models.user import User


class AIProvider(Base):
    __tablename__ = "ai_providers"
    __table_args__ = (
        UniqueConstraint("user_id", "provider", name="uq_ai_providers_user_id_provider"),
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
    provider: Mapped[AIProviderName] = mapped_column(
        enum_column(AIProviderName, name="ai_provider_name", length=20),
        nullable=False,
    )
    encrypted_api_key: Mapped[str | None] = mapped_column(Text, nullable=True)
    model: Mapped[str] = mapped_column(String(120), nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )

    user: Mapped["User"] = relationship(back_populates="ai_providers")

    @property
    def key_configured(self) -> bool:
        return self.encrypted_api_key is not None

    def __repr__(self) -> str:  # pragma: no cover - debugging aid
        return f"<AIProvider id={self.id!s} provider={self.provider!s}>"
