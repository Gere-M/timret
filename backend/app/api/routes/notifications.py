"""
Notifications API — in-app notifications management.
"""
from typing import Optional
from uuid import UUID
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_
import structlog

from app.core.database import get_db
from app.api.middleware.auth import get_current_active_user
from app.models.user import User
from app.models.message import Notification

logger = structlog.get_logger(__name__)
router = APIRouter(prefix="/notifications", tags=["Notifications"])


@router.get("/", summary="Get notifications for current user")
async def get_notifications(
    filter: str = Query("all", pattern="^(all|unread)$"),
    page_size: int = Query(50, ge=1, le=100),
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    """Return paginated notifications with unread count."""
    query = select(Notification).where(Notification.user_id == current_user.id)

    if filter == "unread":
        query = query.where(Notification.is_read.is_(False))

    result = await db.execute(
        query.order_by(Notification.created_at.desc()).limit(page_size)
    )
    notifications = result.scalars().all()

    unread_count_result = await db.execute(
        select(func.count(Notification.id)).where(
            and_(
                Notification.user_id == current_user.id,
                Notification.is_read.is_(False),
            )
        )
    )
    unread_count = unread_count_result.scalar() or 0

    return {
        "notifications": [
            {
                "id":         str(n.id),
                "type":       n.type,
                "title":      n.title,
                "body":       n.body,
                "data":       n.data,
                "is_read":    n.is_read,
                "created_at": n.created_at.isoformat(),
            }
            for n in notifications
        ],
        "unread_count": unread_count,
    }


@router.patch("/{notification_id}/read", summary="Mark a notification as read")
async def mark_notification_read(
    notification_id: str,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Notification).where(
            Notification.id == UUID(notification_id),
            Notification.user_id == current_user.id,
        )
    )
    notification = result.scalar_one_or_none()
    if not notification:
        raise HTTPException(status_code=404, detail="Notification not found")

    notification.is_read = True
    notification.read_at = datetime.now(timezone.utc)
    return {"message": "Marked as read"}


@router.post("/mark-all-read", summary="Mark all notifications as read")
async def mark_all_read(
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Notification).where(
            Notification.user_id == current_user.id,
            Notification.is_read.is_(False),
        )
    )
    now = datetime.now(timezone.utc)
    for n in result.scalars().all():
        n.is_read = True
        n.read_at = now

    return {"message": "All notifications marked as read"}


@router.delete("/{notification_id}", summary="Delete a notification")
async def delete_notification(
    notification_id: str,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Notification).where(
            Notification.id == UUID(notification_id),
            Notification.user_id == current_user.id,
        )
    )
    notification = result.scalar_one_or_none()
    if not notification:
        raise HTTPException(status_code=404, detail="Notification not found")

    await db.delete(notification)
    return {"message": "Notification deleted"}
