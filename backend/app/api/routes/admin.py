"""
Admin routes — user management, profile verification, moderation, analytics.
"""
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_
import structlog

from app.core.database import get_db
from app.api.middleware.auth import require_admin, require_moderator, get_current_active_user
from app.models.user import User, UserStatus, UserRole
from app.models.profile import Profile
from app.models.verification import Verification, VerificationStatus, Report
from app.models.match import Match, Interest, RelationshipProgress, RelationshipStage
from app.services.admin import AdminService

logger = structlog.get_logger(__name__)
router = APIRouter(prefix="/admin", tags=["Admin"])


# ─── Dashboard Analytics ─────────────────────────────────────────────────────

@router.get("/dashboard", summary="Admin dashboard statistics")
async def get_dashboard_stats(
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
):
    """Return platform-wide statistics for admin dashboard."""
    service = AdminService(db)
    stats = await service.get_dashboard_stats()
    return stats


# ─── User Management ─────────────────────────────────────────────────────────

@router.get("/users", summary="List all users")
async def list_users(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    status: Optional[str] = None,
    role: Optional[str] = None,
    search: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_moderator),
):
    """Paginated user list with filtering."""
    service = AdminService(db)
    users, total = await service.list_users(
        page=page,
        page_size=page_size,
        status=status,
        role=role,
        search=search,
    )
    return {
        "users": users,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


@router.get("/users/{user_id}", summary="Get user details")
async def get_user_detail(
    user_id: str,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_moderator),
):
    """Get full user profile and activity details."""
    service = AdminService(db)
    user_detail = await service.get_user_detail(user_id)
    if not user_detail:
        raise HTTPException(status_code=404, detail="User not found")
    return user_detail


@router.patch("/users/{user_id}/status", summary="Update user status")
async def update_user_status(
    user_id: str,
    new_status: str,
    reason: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(require_admin),
):
    """Suspend, ban, or activate a user account."""
    try:
        status_enum = UserStatus(new_status)
    except ValueError:
        raise HTTPException(status_code=400, detail=f"Invalid status: {new_status}")

    service = AdminService(db)
    updated_user = await service.update_user_status(
        user_id=user_id,
        status=status_enum,
        reason=reason,
        admin_id=str(admin.id),
    )

    logger.info(
        "User status updated by admin",
        user_id=user_id,
        new_status=new_status,
        admin_id=str(admin.id),
    )

    return {"message": f"User status updated to {new_status}", "user_id": user_id}


@router.post("/users/{user_id}/approve-profile", summary="Approve user profile")
async def approve_profile(
    user_id: str,
    notes: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(require_moderator),
):
    """Mark a user profile as approved to start receiving matches."""
    service = AdminService(db)
    await service.approve_profile(
        user_id=user_id,
        admin_id=str(admin.id),
        notes=notes,
    )
    return {"message": "Profile approved successfully"}


# ─── Verification Management ─────────────────────────────────────────────────

@router.get("/verifications/pending", summary="Get pending verifications")
async def get_pending_verifications(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=50),
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_moderator),
):
    """Get ID verification requests pending admin review."""
    result = await db.execute(
        select(Verification)
        .where(Verification.status == VerificationStatus.PENDING)
        .order_by(Verification.created_at.asc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    verifications = result.scalars().all()
    return {"verifications": verifications, "page": page}


@router.post("/verifications/{verification_id}/review", summary="Review verification")
async def review_verification(
    verification_id: str,
    approved: bool,
    rejection_reason: Optional[str] = None,
    notes: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(require_moderator),
):
    """Approve or reject an identity verification request."""
    service = AdminService(db)
    await service.review_verification(
        verification_id=verification_id,
        approved=approved,
        reviewer_id=str(admin.id),
        rejection_reason=rejection_reason,
        notes=notes,
    )
    return {"message": "Verification reviewed successfully"}


# ─── Reports Management ──────────────────────────────────────────────────────

@router.get("/reports", summary="Get open reports")
async def get_reports(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=50),
    is_resolved: bool = False,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_moderator),
):
    """Get user reports for review."""
    result = await db.execute(
        select(Report)
        .where(Report.is_resolved == is_resolved)
        .order_by(Report.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    reports = result.scalars().all()
    return {"reports": reports, "page": page}


@router.post("/reports/{report_id}/resolve", summary="Resolve a report")
async def resolve_report(
    report_id: str,
    resolution_notes: str,
    action_taken: str,
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(require_moderator),
):
    """Mark a report as resolved with action taken."""
    service = AdminService(db)
    await service.resolve_report(
        report_id=report_id,
        resolver_id=str(admin.id),
        resolution_notes=resolution_notes,
        action_taken=action_taken,
    )
    return {"message": "Report resolved"}


# ─── Success Stories ─────────────────────────────────────────────────────────

@router.get("/success-stories", summary="Get success stories")
async def get_success_stories(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=50),
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_moderator),
):
    """Get couples who marked their relationship as 'together'."""
    result = await db.execute(
        select(RelationshipProgress)
        .where(RelationshipProgress.stage == RelationshipStage.TOGETHER)
        .order_by(RelationshipProgress.stage_updated_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    stories = result.scalars().all()
    return {"success_stories": stories, "page": page}
