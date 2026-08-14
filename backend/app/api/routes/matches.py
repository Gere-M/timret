"""
Matching routes — browse matches, send/respond to interests,
relationship stages, virtual gifts.
"""
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, or_
import structlog

from app.core.database import get_db
from app.api.middleware.auth import get_current_approved_user
from app.models.user import User
from app.models.match import Match, Interest, InterestStatus, RelationshipProgress
from app.schemas.match import (
    MatchListResponse, SendInterestRequest, InterestResponse,
    RespondInterestRequest, UpdateRelationshipStageRequest, SendGiftRequest,
)
from app.services.matching import MatchingService
from app.services.notification import NotificationService

logger = structlog.get_logger(__name__)
router = APIRouter(prefix="/matches", tags=["Matching"])


@router.get(
    "/",
    response_model=MatchListResponse,
    summary="Get AI-computed match recommendations",
)
async def get_matches(
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=50),
    min_score: float = Query(40.0, ge=0, le=100),
    current_user: User = Depends(get_current_approved_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Return paginated list of AI-scored match recommendations.
    Sorted by compatibility score descending.
    Respects daily match limits based on subscription tier.
    """
    service = MatchingService(db)
    matches, total = await service.get_matches_for_user(
        user_id=current_user.id,
        page=page,
        page_size=page_size,
        min_score=min_score,
        is_premium=current_user.is_premium,
    )

    return MatchListResponse(
        matches=matches,
        total=total,
        page=page,
        page_size=page_size,
        has_more=(page * page_size) < total,
    )


@router.post(
    "/interests",
    response_model=InterestResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Send interest to another user",
)
async def send_interest(
    data: SendInterestRequest,
    current_user: User = Depends(get_current_approved_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Send interest to another user.
    If they have also sent interest → mutual match → chat unlocked.
    """
    # Check not sending to self
    if str(current_user.id) == data.receiver_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot send interest to yourself",
        )

    # Check not already sent
    existing = await db.execute(
        select(Interest).where(
            Interest.sender_id == current_user.id,
            Interest.receiver_id == data.receiver_id,
        )
    )
    if existing.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Interest already sent to this user",
        )

    service = MatchingService(db)
    interest, is_mutual = await service.send_interest(
        sender_id=current_user.id,
        receiver_id=data.receiver_id,
        message=data.message,
    )

    # Notify receiver
    await NotificationService.notify_new_interest(
        sender=current_user,
        receiver_id=data.receiver_id,
        is_mutual=is_mutual,
    )

    if is_mutual:
        logger.info(
            "Mutual match created",
            user_a=str(current_user.id),
            user_b=data.receiver_id,
        )

    return InterestResponse.model_validate(interest)


@router.get(
    "/interests/received",
    summary="Get interests received",
)
async def get_received_interests(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=50),
    current_user: User = Depends(get_current_approved_user),
    db: AsyncSession = Depends(get_db),
):
    """Get all interests received by the current user."""
    offset = (page - 1) * page_size
    result = await db.execute(
        select(Interest)
        .where(
            Interest.receiver_id == current_user.id,
            Interest.status == InterestStatus.PENDING,
        )
        .offset(offset)
        .limit(page_size)
        .order_by(Interest.created_at.desc())
    )
    interests = result.scalars().all()
    return {"interests": [InterestResponse.model_validate(i) for i in interests]}


@router.post("/interests/respond", summary="Accept or decline an interest")
async def respond_to_interest(
    data: RespondInterestRequest,
    current_user: User = Depends(get_current_approved_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Accept or decline a received interest.
    If accepted and sender also has pending interest → mutual match.
    """
    result = await db.execute(
        select(Interest).where(
            Interest.id == data.interest_id,
            Interest.receiver_id == current_user.id,
        )
    )
    interest = result.scalar_one_or_none()
    if not interest:
        raise HTTPException(status_code=404, detail="Interest not found")

    if interest.status != InterestStatus.PENDING:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Interest already responded to",
        )

    service = MatchingService(db)
    updated_interest, conversation = await service.respond_to_interest(
        interest=interest,
        accepted=data.accept,
    )

    if data.accept and conversation:
        await NotificationService.notify_interest_accepted(
            receiver=current_user,
            sender_id=str(interest.sender_id),
            conversation_id=str(conversation.id),
        )

    return {
        "interest": InterestResponse.model_validate(updated_interest),
        "conversation_id": str(conversation.id) if conversation else None,
        "message": "Interest accepted — chat unlocked!" if data.accept else "Interest declined",
    }


@router.patch("/relationship-stage", summary="Update relationship stage")
async def update_relationship_stage(
    data: UpdateRelationshipStageRequest,
    current_user: User = Depends(get_current_approved_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Progress a relationship to the next stage.
    Both users must be in an active match.
    """
    service = MatchingService(db)
    progress = await service.update_stage(
        user_a_id=current_user.id,
        user_b_id=data.user_b_id,
        stage=data.stage,
        notes=data.notes,
    )

    # Celebrate success if together
    if data.stage == "together":
        await NotificationService.notify_success_story(
            user_a_id=str(current_user.id),
            user_b_id=data.user_b_id,
        )

    return {"message": "Relationship stage updated", "stage": progress.stage}


@router.post("/gifts", summary="Send a virtual gift", status_code=status.HTTP_201_CREATED)
async def send_virtual_gift(
    data: SendGiftRequest,
    current_user: User = Depends(get_current_approved_user),
    db: AsyncSession = Depends(get_db),
):
    """Send a virtual gift to another user."""
    service = MatchingService(db)
    gift = await service.send_gift(
        sender_id=current_user.id,
        receiver_id=data.receiver_id,
        gift_type=data.gift_type,
        message=data.message,
    )

    await NotificationService.notify_virtual_gift(
        sender=current_user,
        receiver_id=data.receiver_id,
        gift_name=gift.gift_name,
    )

    return {"message": "Gift sent successfully", "gift": gift}
