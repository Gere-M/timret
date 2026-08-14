"""
Matching service — orchestrates match queries, interest management,
relationship stage updates, and gift sending.
"""
from datetime import datetime, timezone, timedelta
from typing import Optional, Tuple
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, or_
import structlog

from app.models.match import (
    Match, Interest, InterestStatus,
    RelationshipProgress, RelationshipStage, VirtualGift
)
from app.models.message import Conversation, conversation_participants
from app.models.user import User
from app.core.config import settings

logger = structlog.get_logger(__name__)

GIFT_CATALOG = {
    "rose": {"name": "Red Rose", "icon": "🌹", "price_etb": 10.0},
    "coffee": {"name": "Ethiopian Coffee", "icon": "☕", "price_etb": 15.0},
    "ring": {"name": "Gold Ring", "icon": "💍", "price_etb": 50.0},
    "heart": {"name": "Heart", "icon": "❤️", "price_etb": 5.0},
    "star": {"name": "Gold Star", "icon": "⭐", "price_etb": 8.0},
}


class MatchingService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_matches_for_user(
        self,
        user_id: UUID,
        page: int = 1,
        page_size: int = 10,
        min_score: float = 40.0,
        is_premium: bool = False,
    ) -> Tuple[list, int]:
        """Get AI-computed matches for a user, sorted by score."""
        # Daily limit enforcement
        max_matches = settings.MAX_PREMIUM_MATCHES if is_premium else settings.MAX_DAILY_MATCHES

        offset = (page - 1) * page_size
        effective_limit = min(page_size, max_matches - offset)

        if effective_limit <= 0:
            return [], 0

        result = await self.db.execute(
            select(Match)
            .where(
                and_(
                    or_(Match.user_a_id == user_id, Match.user_b_id == user_id),
                    Match.total_score >= min_score,
                    Match.is_active.is_(True),
                )
            )
            .order_by(Match.total_score.desc())
            .offset(offset)
            .limit(effective_limit)
        )
        matches = result.scalars().all()

        # Build response cards
        match_cards = []
        for match in matches:
            other_id = match.user_b_id if match.user_a_id == user_id else match.user_a_id
            other_user = await self.db.get(User, other_id)
            if not other_user or not other_user.profile:
                continue

            profile = other_user.profile
            match_cards.append({
                "match_id": str(match.id),
                "matched_user_id": str(other_id),
                "profile": {
                    "user_id": str(other_id),
                    "display_name": profile.display_name or profile.first_name,
                    "age": profile.age,
                    "city": profile.city,
                    "religion": profile.religion.value if profile.religion else None,
                    "education_level": profile.education_level.value if profile.education_level else None,
                    "profession": profile.profession,
                    "profile_photo_url": profile.profile_photo_url,
                    "photos_blurred": profile.photos_private,
                    "bio_preview": (profile.bio or "")[:100],
                },
                "total_score": match.total_score,
                "compatibility_percentage": min(100, int(match.total_score)),
                "match_explanation": match.match_explanation,
                "compatibility_highlights": match.compatibility_highlights or [],
                "computed_at": match.computed_at.isoformat(),
            })

        return match_cards, len(match_cards)

    async def send_interest(
        self, sender_id: UUID, receiver_id: str, message: Optional[str] = None
    ) -> Tuple[Interest, bool]:
        """
        Create an interest record.
        Returns (interest, is_mutual).
        If mutual, creates/activates the conversation.
        """
        receiver_uuid = UUID(receiver_id)

        interest = Interest(
            sender_id=sender_id,
            receiver_id=receiver_uuid,
            message=message,
            status=InterestStatus.PENDING,
            expires_at=datetime.now(timezone.utc) + timedelta(days=30),
        )
        self.db.add(interest)

        # Check for mutual interest
        existing = await self.db.execute(
            select(Interest).where(
                Interest.sender_id == receiver_uuid,
                Interest.receiver_id == sender_id,
                Interest.status == InterestStatus.PENDING,
            )
        )
        mutual_interest = existing.scalar_one_or_none()

        is_mutual = False
        if mutual_interest:
            mutual_interest.status = InterestStatus.ACCEPTED
            interest.status = InterestStatus.ACCEPTED
            await self._create_conversation(sender_id, receiver_uuid)
            is_mutual = True

        await self.db.flush()
        return interest, is_mutual

    async def respond_to_interest(
        self, interest: Interest, accepted: bool
    ) -> Tuple[Interest, Optional[Conversation]]:
        """Accept or decline a received interest."""
        interest.status = InterestStatus.ACCEPTED if accepted else InterestStatus.DECLINED
        interest.responded_at = datetime.now(timezone.utc)

        conversation = None
        if accepted:
            conversation = await self._create_conversation(
                interest.receiver_id, interest.sender_id
            )

        await self.db.flush()
        return interest, conversation

    async def _create_conversation(self, user_a: UUID, user_b: UUID) -> Conversation:
        """Create a conversation between two matched users."""
        # Check conversation doesn't already exist
        result = await self.db.execute(
            select(Conversation)
            .join(
                conversation_participants,
                Conversation.id == conversation_participants.c.conversation_id,
            )
            .where(conversation_participants.c.user_id == user_a)
        )
        existing_conversations = result.scalars().all()

        for conv in existing_conversations:
            participants = [p.id for p in conv.participants]
            if user_a in participants and user_b in participants:
                return conv

        user_a_obj = await self.db.get(User, user_a)
        user_b_obj = await self.db.get(User, user_b)

        conversation = Conversation()
        conversation.participants = [user_a_obj, user_b_obj]
        self.db.add(conversation)
        await self.db.flush()

        # Create initial relationship progress
        progress = RelationshipProgress(
            user_a_id=user_a,
            user_b_id=user_b,
            stage=RelationshipStage.MATCHED,
            stage_updated_at=datetime.now(timezone.utc),
        )
        self.db.add(progress)

        return conversation

    async def update_stage(
        self, user_a_id: UUID, user_b_id: str, stage: str, notes: Optional[str] = None
    ) -> RelationshipProgress:
        """Update relationship progress stage."""
        user_b_uuid = UUID(user_b_id)
        try:
            stage_enum = RelationshipStage(stage)
        except ValueError:
            from fastapi import HTTPException
            raise HTTPException(status_code=400, detail=f"Invalid stage: {stage}")

        result = await self.db.execute(
            select(RelationshipProgress).where(
                or_(
                    and_(RelationshipProgress.user_a_id == user_a_id,
                         RelationshipProgress.user_b_id == user_b_uuid),
                    and_(RelationshipProgress.user_a_id == user_b_uuid,
                         RelationshipProgress.user_b_id == user_a_id),
                )
            )
        )
        progress = result.scalar_one_or_none()
        if not progress:
            from fastapi import HTTPException
            raise HTTPException(status_code=404, detail="Relationship progress not found")

        progress.stage = stage_enum
        progress.stage_updated_at = datetime.now(timezone.utc)
        if notes:
            progress.notes = notes

        return progress

    async def send_gift(
        self,
        sender_id: UUID,
        receiver_id: str,
        gift_type: str,
        message: Optional[str] = None,
    ) -> VirtualGift:
        """Send a virtual gift to another user."""
        if gift_type not in GIFT_CATALOG:
            from fastapi import HTTPException
            raise HTTPException(status_code=400, detail=f"Unknown gift type: {gift_type}")

        gift_info = GIFT_CATALOG[gift_type]
        gift = VirtualGift(
            sender_id=sender_id,
            receiver_id=UUID(receiver_id),
            gift_type=gift_type,
            gift_name=gift_info["name"],
            gift_icon=gift_info["icon"],
            price_etb=gift_info["price_etb"],
            message=message,
        )
        self.db.add(gift)
        await self.db.flush()
        return gift
