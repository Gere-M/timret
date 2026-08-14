"""
Admin service — user management, verification review, reports, analytics.
"""
from datetime import datetime, timezone
from typing import Optional, Tuple
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_
import structlog

from app.models.user import User, UserStatus, UserRole
from app.models.profile import Profile
from app.models.verification import Verification, VerificationStatus, Report
from app.models.match import Match, Interest, RelationshipProgress, RelationshipStage

logger = structlog.get_logger(__name__)


class AdminService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_dashboard_stats(self) -> dict:
        """Aggregate platform-wide statistics."""
        total_users = await self.db.scalar(select(func.count(User.id)))
        active_users = await self.db.scalar(
            select(func.count(User.id)).where(User.status == UserStatus.ACTIVE)
        )
        pending_verification = await self.db.scalar(
            select(func.count(Verification.id)).where(
                Verification.status == VerificationStatus.PENDING
            )
        )
        total_matches = await self.db.scalar(select(func.count(Match.id)))
        success_stories = await self.db.scalar(
            select(func.count(RelationshipProgress.id)).where(
                RelationshipProgress.stage == RelationshipStage.TOGETHER
            )
        )
        online_users = await self.db.scalar(
            select(func.count(User.id)).where(User.is_online.is_(True))
        )

        return {
            "total_users": total_users or 0,
            "active_users": active_users or 0,
            "online_users": online_users or 0,
            "pending_verifications": pending_verification or 0,
            "total_matches": total_matches or 0,
            "success_stories": success_stories or 0,
        }

    async def list_users(
        self,
        page: int,
        page_size: int,
        status: Optional[str],
        role: Optional[str],
        search: Optional[str],
    ) -> Tuple[list, int]:
        """Paginated user list with optional filters."""
        query = select(User)

        filters = []
        if status:
            try:
                filters.append(User.status == UserStatus(status))
            except ValueError:
                pass
        if role:
            try:
                filters.append(User.role == UserRole(role))
            except ValueError:
                pass

        if filters:
            query = query.where(and_(*filters))

        count_result = await self.db.scalar(
            select(func.count()).select_from(query.subquery())
        )

        result = await self.db.execute(
            query.order_by(User.created_at.desc())
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
        users = result.scalars().all()

        user_dicts = []
        for user in users:
            user_dicts.append({
                "id": str(user.id),
                "phone": user.phone,
                "email": user.email,
                "role": user.role.value,
                "status": user.status.value,
                "subscription_tier": user.subscription_tier.value,
                "phone_verified": user.phone_verified,
                "identity_verified": user.identity_verified,
                "profile_approved": user.profile_approved,
                "created_at": user.created_at.isoformat(),
                "last_login_at": user.last_login_at.isoformat()
                if user.last_login_at else None,
            })

        return user_dicts, count_result or 0

    async def get_user_detail(self, user_id: str) -> Optional[dict]:
        """Get full user detail including profile."""
        result = await self.db.execute(
            select(User).where(User.id == UUID(user_id))
        )
        user = result.scalar_one_or_none()
        if not user:
            return None

        return {
            "id": str(user.id),
            "phone": user.phone,
            "email": user.email,
            "role": user.role.value,
            "status": user.status.value,
            "subscription_tier": user.subscription_tier.value,
            "phone_verified": user.phone_verified,
            "identity_verified": user.identity_verified,
            "profile_approved": user.profile_approved,
            "failed_login_attempts": user.failed_login_attempts,
            "created_at": user.created_at.isoformat(),
            "last_login_at": user.last_login_at.isoformat()
            if user.last_login_at else None,
            "profile": {
                "first_name": user.profile.first_name if user.profile else None,
                "last_name": user.profile.last_name if user.profile else None,
                "completion_percentage": user.profile.completion_percentage
                if user.profile else 0,
                "is_complete": user.profile.is_complete if user.profile else False,
            },
        }

    async def update_user_status(
        self, user_id: str, status: UserStatus,
        reason: Optional[str], admin_id: str
    ) -> User:
        result = await self.db.execute(select(User).where(User.id == UUID(user_id)))
        user = result.scalar_one_or_none()
        if not user:
            from fastapi import HTTPException
            raise HTTPException(status_code=404, detail="User not found")

        user.status = status
        await self.db.flush()
        return user

    async def approve_profile(
        self, user_id: str, admin_id: str, notes: Optional[str] = None
    ) -> None:
        result = await self.db.execute(select(User).where(User.id == UUID(user_id)))
        user = result.scalar_one_or_none()
        if not user:
            from fastapi import HTTPException
            raise HTTPException(status_code=404, detail="User not found")
        user.profile_approved = True
        if user.profile and notes:
            user.profile.admin_notes = notes

    async def review_verification(
        self,
        verification_id: str,
        approved: bool,
        reviewer_id: str,
        rejection_reason: Optional[str],
        notes: Optional[str],
    ) -> None:
        result = await self.db.execute(
            select(Verification).where(Verification.id == UUID(verification_id))
        )
        verification = result.scalar_one_or_none()
        if not verification:
            from fastapi import HTTPException
            raise HTTPException(status_code=404, detail="Verification not found")

        verification.status = (
            VerificationStatus.APPROVED if approved else VerificationStatus.REJECTED
        )
        verification.reviewed_by_id = UUID(reviewer_id)
        verification.reviewed_at = datetime.now(timezone.utc)
        verification.rejection_reason = rejection_reason
        verification.admin_notes = notes

        if approved:
            result = await self.db.execute(
                select(User).where(User.id == verification.user_id)
            )
            user = result.scalar_one_or_none()
            if user:
                user.identity_verified = True

    async def resolve_report(
        self,
        report_id: str,
        resolver_id: str,
        resolution_notes: str,
        action_taken: str,
    ) -> None:
        result = await self.db.execute(
            select(Report).where(Report.id == UUID(report_id))
        )
        report = result.scalar_one_or_none()
        if not report:
            from fastapi import HTTPException
            raise HTTPException(status_code=404, detail="Report not found")

        report.is_resolved = True
        report.resolved_by_id = UUID(resolver_id)
        report.resolution_notes = resolution_notes
        report.resolved_at = datetime.now(timezone.utc)
