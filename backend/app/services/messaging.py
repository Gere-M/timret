"""
Messaging service — conversation management and message operations.
"""
from datetime import datetime, timezone
from typing import List, Optional, Tuple
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, func, text
import structlog

from app.models.message import (
    Conversation, Message, MessageType, MessageStatus,
    conversation_participants
)

logger = structlog.get_logger(__name__)


class MessagingService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def verify_participant(self, conversation_id: str, user_id: UUID) -> bool:
        """Check if user is a participant in the conversation."""
        result = await self.db.execute(
            select(conversation_participants).where(
                and_(
                    conversation_participants.c.conversation_id == UUID(conversation_id),
                    conversation_participants.c.user_id == user_id,
                )
            )
        )
        return result.one_or_none() is not None

    async def get_conversations(
        self, user_id: UUID, page: int = 1, page_size: int = 20
    ) -> Tuple[list, int]:
        """Get paginated list of conversations for a user."""
        result = await self.db.execute(
            select(Conversation)
            .join(
                conversation_participants,
                Conversation.id == conversation_participants.c.conversation_id,
            )
            .where(
                and_(
                    conversation_participants.c.user_id == user_id,
                    Conversation.is_active.is_(True),
                )
            )
            .order_by(Conversation.last_message_at.desc().nullslast())
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
        conversations = result.scalars().all()

        conv_responses = []
        for conv in conversations:
            other_participant = next(
                (p for p in conv.participants if p.id != user_id), None
            )
            if not other_participant:
                continue

            unread = await self._count_unread(str(conv.id), user_id)

            conv_responses.append({
                "id": str(conv.id),
                "participants": [
                    {
                        "user_id": str(p.id),
                        "display_name": (p.profile.display_name or p.profile.first_name)
                        if p.profile else "Unknown",
                        "profile_photo_url": p.profile.profile_photo_url if p.profile else None,
                        "is_online": p.is_online,
                    }
                    for p in conv.participants
                ],
                "last_message_at": conv.last_message_at.isoformat()
                if conv.last_message_at else None,
                "last_message_preview": conv.last_message_preview,
                "unread_count": unread,
                "is_active": conv.is_active,
            })

        return conv_responses, len(conv_responses)

    async def get_messages(
        self, conversation_id: str, page: int = 1, page_size: int = 50
    ) -> Tuple[list, int]:
        """Get paginated messages in reverse chronological order."""
        result = await self.db.execute(
            select(Message)
            .where(
                and_(
                    Message.conversation_id == UUID(conversation_id),
                    Message.is_deleted.is_(False),
                )
            )
            .order_by(Message.created_at.desc())
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
        messages = result.scalars().all()
        return list(reversed(messages)), len(messages)

    async def send_message(
        self,
        conversation_id: str,
        sender_id: UUID,
        content: Optional[str],
        message_type: str = "text",
        media_url: Optional[str] = None,
    ) -> Message:
        """Send a message and update conversation preview."""
        try:
            msg_type = MessageType(message_type)
        except ValueError:
            msg_type = MessageType.TEXT

        message = Message(
            conversation_id=UUID(conversation_id),
            sender_id=sender_id,
            message_type=msg_type,
            content=content,
            media_url=media_url,
            status=MessageStatus.SENT,
        )
        self.db.add(message)

        # Update conversation preview
        conv_result = await self.db.execute(
            select(Conversation).where(Conversation.id == UUID(conversation_id))
        )
        conversation = conv_result.scalar_one_or_none()
        if conversation:
            conversation.last_message_at = datetime.now(timezone.utc)
            conversation.last_message_preview = (content or "📎 Media")[:100]

        await self.db.flush()
        return message

    async def mark_messages_read(
        self,
        conversation_id: str,
        user_id: UUID,
        message_ids: List[str],
    ) -> None:
        """Mark specific messages as read."""
        now = datetime.now(timezone.utc)
        for msg_id in message_ids:
            result = await self.db.execute(
                select(Message).where(
                    and_(
                        Message.id == UUID(msg_id),
                        Message.conversation_id == UUID(conversation_id),
                        Message.sender_id != user_id,  # Can't mark own messages
                    )
                )
            )
            message = result.scalar_one_or_none()
            if message and message.status != MessageStatus.READ:
                message.status = MessageStatus.READ
                message.read_at = now

    async def _count_unread(self, conversation_id: str, user_id: UUID) -> int:
        """Count unread messages in a conversation for a user."""
        result = await self.db.execute(
            select(func.count(Message.id)).where(
                and_(
                    Message.conversation_id == UUID(conversation_id),
                    Message.sender_id != user_id,
                    Message.status != MessageStatus.READ,
                    Message.is_deleted.is_(False),
                )
            )
        )
        return result.scalar() or 0
