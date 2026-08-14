"""
User model — core authentication and account management.
Separated from profile to keep auth lean and profile rich.
"""
import uuid
from datetime import datetime
from enum import Enum
from typing import List, Optional, TYPE_CHECKING

from sqlalchemy import (
    Boolean, DateTime, ForeignKey, Integer,
    String, Text, Enum as SAEnum, Index
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy import JSON
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import BaseModel

if TYPE_CHECKING:
    from app.models.profile import Profile
    from app.models.match import Match, Interest
    from app.models.message import Conversation
    from app.models.verification import Verification


class UserRole(str, Enum):
    USER = "user"
    ADMIN = "admin"
    MODERATOR = "moderator"
    MATCHMAKER = "matchmaker"  # Traditional matchmaker agency


class UserStatus(str, Enum):
    PENDING_VERIFICATION = "pending_verification"
    ACTIVE = "active"
    SUSPENDED = "suspended"
    BANNED = "banned"
    DEACTIVATED = "deactivated"


class SubscriptionTier(str, Enum):
    FREE = "free"
    PREMIUM = "premium"
    DIASPORA = "diaspora"


class User(BaseModel):
    """
    Core user account model.
    Handles authentication, authorization, and account status.
    """
    __tablename__ = "users"

    # ─── Identity ────────────────────────────────────────────────────
    email: Mapped[Optional[str]] = mapped_column(
        String(255), unique=True, index=True, nullable=True
    )
    phone: Mapped[Optional[str]] = mapped_column(
        String(20), unique=False, index=True, nullable=True
    )
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)

    # ─── Role & Status ───────────────────────────────────────────────
    role: Mapped[UserRole] = mapped_column(
        SAEnum(UserRole), default=UserRole.USER, nullable=False
    )
    status: Mapped[UserStatus] = mapped_column(
        SAEnum(UserStatus),
        default=UserStatus.PENDING_VERIFICATION,
        nullable=False,
        index=True,
    )

    # ─── Subscription ────────────────────────────────────────────────
    subscription_tier: Mapped[SubscriptionTier] = mapped_column(
        SAEnum(SubscriptionTier),
        default=SubscriptionTier.FREE,
        nullable=False,
    )
    subscription_expires_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    # ─── Verification ────────────────────────────────────────────────
    email_verified: Mapped[bool] = mapped_column(Boolean, default=False)
    phone_verified: Mapped[bool] = mapped_column(Boolean, default=False)
    identity_verified: Mapped[bool] = mapped_column(Boolean, default=False)
    profile_approved: Mapped[bool] = mapped_column(Boolean, default=False)

    # ─── Security ────────────────────────────────────────────────────
    failed_login_attempts: Mapped[int] = mapped_column(Integer, default=0)
    locked_until: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    last_login_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    last_login_ip: Mapped[Optional[str]] = mapped_column(String(45), nullable=True)
    password_changed_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    # ─── Activity ────────────────────────────────────────────────────
    last_active_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    is_online: Mapped[bool] = mapped_column(Boolean, default=False)

    # ─── Metadata ────────────────────────────────────────────────────
    device_tokens: Mapped[Optional[dict]] = mapped_column(
        JSON, default=dict, nullable=True
    )  # For push notifications

    # ─── Relationships ────────────────────────────────────────────────
    profile: Mapped[Optional["Profile"]] = relationship(
        "Profile", back_populates="user", uselist=False, lazy="selectin"
    )
    verifications: Mapped[List["Verification"]] = relationship(
        "Verification",
        foreign_keys="Verification.user_id",
        back_populates="user",
        lazy="dynamic",
    )
    sent_interests: Mapped[List["Interest"]] = relationship(
        "Interest", foreign_keys="Interest.sender_id", back_populates="sender"
    )
    received_interests: Mapped[List["Interest"]] = relationship(
        "Interest", foreign_keys="Interest.receiver_id", back_populates="receiver"
    )
    conversations: Mapped[List["Conversation"]] = relationship(
        "Conversation",
        secondary="conversation_participants",
        back_populates="participants",
    )

    # ─── Indexes ─────────────────────────────────────────────────────
    __table_args__ = (
        Index("ix_users_status_role", "status", "role"),
        Index("ix_users_subscription", "subscription_tier", "subscription_expires_at"),
    )

    def __repr__(self) -> str:
        return f"<User id={self.id} phone={self.phone} role={self.role}>"

    @property
    def is_active(self) -> bool:
        return self.status == UserStatus.ACTIVE

    @property
    def is_premium(self) -> bool:
        if self.subscription_tier == SubscriptionTier.FREE:
            return False
        if self.subscription_expires_at:
            from datetime import timezone
            from datetime import datetime
            return datetime.now(timezone.utc) < self.subscription_expires_at
        return False


class RefreshToken(BaseModel):
    """Stores refresh tokens for JWT rotation security."""
    __tablename__ = "refresh_tokens"

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    token_hash: Mapped[str] = mapped_column(String(255), unique=True, nullable=False)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    revoked: Mapped[bool] = mapped_column(Boolean, default=False)
    device_info: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    ip_address: Mapped[Optional[str]] = mapped_column(String(45), nullable=True)

    user: Mapped["User"] = relationship("User")

    __table_args__ = (
        Index("ix_refresh_tokens_user_id", "user_id"),
        Index("ix_refresh_tokens_token_hash", "token_hash"),
    )
