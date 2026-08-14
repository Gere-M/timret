"""
Matching models — compatibility scores, interests, and relationship stages.
"""
import uuid
from datetime import datetime
from enum import Enum
from typing import Optional, TYPE_CHECKING

from sqlalchemy import (
    Boolean, DateTime, Float, ForeignKey,
    Integer, String, Text, Enum as SAEnum, Index, UniqueConstraint
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy import JSON
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import BaseModel

if TYPE_CHECKING:
    from app.models.user import User
    from app.models.profile import Profile


class InterestStatus(str, Enum):
    PENDING = "pending"
    ACCEPTED = "accepted"
    DECLINED = "declined"
    EXPIRED = "expired"


class RelationshipStage(str, Enum):
    MATCHED = "matched"
    CHATTING = "chatting"
    VIDEO_CALLED = "video_called"
    MET_IN_PERSON = "met_in_person"
    DATING = "dating"
    TOGETHER = "together"
    NOT_COMPATIBLE = "not_compatible"


class Match(BaseModel):
    """
    Compatibility score between two users computed by AI engine.
    Created when both users pass each other's hard filters.
    """
    __tablename__ = "matches"

    user_a_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
    )
    user_b_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
    )

    # ─── Scores ──────────────────────────────────────────────────────
    total_score: Mapped[float] = mapped_column(Float, nullable=False)
    religion_score: Mapped[float] = mapped_column(Float, default=0.0)
    location_score: Mapped[float] = mapped_column(Float, default=0.0)
    age_score: Mapped[float] = mapped_column(Float, default=0.0)
    education_score: Mapped[float] = mapped_column(Float, default=0.0)
    lifestyle_score: Mapped[float] = mapped_column(Float, default=0.0)
    values_score: Mapped[float] = mapped_column(Float, default=0.0)
    personality_score: Mapped[float] = mapped_column(Float, default=0.0)
    mutual_preference_score: Mapped[float] = mapped_column(Float, default=0.0)
    semantic_similarity_score: Mapped[float] = mapped_column(Float, default=0.0)

    # ─── AI Explanation ──────────────────────────────────────────────
    match_explanation: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    compatibility_highlights: Mapped[Optional[list]] = mapped_column(JSON, default=list)

    # ─── Status ──────────────────────────────────────────────────────
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    computed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    expires_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    # ─── Relationships ───────────────────────────────────────────────
    user_a: Mapped["User"] = relationship("User", foreign_keys=[user_a_id])
    user_b: Mapped["User"] = relationship("User", foreign_keys=[user_b_id])

    __table_args__ = (
        UniqueConstraint("user_a_id", "user_b_id", name="uq_match_pair"),
        Index("ix_matches_user_a", "user_a_id"),
        Index("ix_matches_user_b", "user_b_id"),
        Index("ix_matches_score", "total_score"),
    )


class Interest(BaseModel):
    """
    Interest sent from one user to another.
    When both send interest → match is activated → chat unlocked.
    """
    __tablename__ = "interests"

    sender_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
    )
    receiver_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
    )
    status: Mapped[InterestStatus] = mapped_column(
        SAEnum(InterestStatus), default=InterestStatus.PENDING, nullable=False
    )
    message: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    expires_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    responded_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    sender: Mapped["User"] = relationship(
        "User", foreign_keys=[sender_id], back_populates="sent_interests"
    )
    receiver: Mapped["User"] = relationship(
        "User", foreign_keys=[receiver_id], back_populates="received_interests"
    )

    __table_args__ = (
        UniqueConstraint("sender_id", "receiver_id", name="uq_interest_pair"),
        Index("ix_interests_sender", "sender_id"),
        Index("ix_interests_receiver", "receiver_id"),
        Index("ix_interests_status", "status"),
    )


class RelationshipProgress(BaseModel):
    """
    Tracks the journey between two matched users through all stages.
    """
    __tablename__ = "relationship_progress"

    user_a_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    user_b_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    stage: Mapped[RelationshipStage] = mapped_column(
        SAEnum(RelationshipStage),
        default=RelationshipStage.MATCHED,
        nullable=False,
    )
    stage_updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False
    )
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    is_success_story: Mapped[bool] = mapped_column(Boolean, default=False)
    success_story_text: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    user_a: Mapped["User"] = relationship("User", foreign_keys=[user_a_id])
    user_b: Mapped["User"] = relationship("User", foreign_keys=[user_b_id])

    __table_args__ = (
        UniqueConstraint("user_a_id", "user_b_id", name="uq_relationship_pair"),
        Index("ix_relationship_stage", "stage"),
    )


class VirtualGift(BaseModel):
    """Virtual gifts sent between users."""
    __tablename__ = "virtual_gifts"

    sender_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    receiver_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    gift_type: Mapped[str] = mapped_column(String(50), nullable=False)
    gift_name: Mapped[str] = mapped_column(String(100), nullable=False)
    gift_icon: Mapped[str] = mapped_column(String(50), nullable=False)
    price_etb: Mapped[float] = mapped_column(Float, nullable=False)
    message: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)
    is_read: Mapped[bool] = mapped_column(Boolean, default=False)

    sender: Mapped["User"] = relationship("User", foreign_keys=[sender_id])
    receiver: Mapped["User"] = relationship("User", foreign_keys=[receiver_id])
