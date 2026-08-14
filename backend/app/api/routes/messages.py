"""
Messaging routes — conversations, messages, and read receipts.
"""
from fastapi import APIRouter, Depends, HTTPException, Query, status, UploadFile, File
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_
import structlog

from app.core.database import get_db
from app.api.middleware.auth import get_current_approved_user
from app.models.user import User
from app.models.message import Conversation, Message, conversation_participants
from app.schemas.message import (
    SendMessageRequest, MessageResponse, ConversationResponse,
    ConversationListResponse, MarkReadRequest,
)
from app.services.messaging import MessagingService

logger = structlog.get_logger(__name__)
router = APIRouter(prefix="/messages", tags=["Messaging"])


@router.get(
    "/conversations",
    response_model=ConversationListResponse,
    summary="Get all conversations",
)
async def get_conversations(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=50),
    current_user: User = Depends(get_current_approved_user),
    db: AsyncSession = Depends(get_db),
):
    """Return all active conversations for the authenticated user."""
    service = MessagingService(db)
    conversations, total = await service.get_conversations(
        user_id=current_user.id,
        page=page,
        page_size=page_size,
    )
    return ConversationListResponse(conversations=conversations, total=total)


@router.get(
    "/conversations/{conversation_id}",
    summary="Get messages in a conversation",
)
async def get_conversation_messages(
    conversation_id: str,
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=100),
    current_user: User = Depends(get_current_approved_user),
    db: AsyncSession = Depends(get_db),
):
    """Get paginated messages for a specific conversation."""
    service = MessagingService(db)

    # Verify user is a participant
    is_participant = await service.verify_participant(
        conversation_id=conversation_id,
        user_id=current_user.id,
    )
    if not is_participant:
        raise HTTPException(status_code=403, detail="Access denied to this conversation")

    messages, total = await service.get_messages(
        conversation_id=conversation_id,
        page=page,
        page_size=page_size,
    )

    return {
        "messages": [MessageResponse.model_validate(m) for m in messages],
        "total": total,
        "page": page,
    }


@router.post(
    "/",
    response_model=MessageResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Send a message",
)
async def send_message(
    data: SendMessageRequest,
    current_user: User = Depends(get_current_approved_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Send a text message in a conversation.
    User must be a participant in the conversation.
    """
    service = MessagingService(db)

    is_participant = await service.verify_participant(
        conversation_id=data.conversation_id,
        user_id=current_user.id,
    )
    if not is_participant:
        raise HTTPException(status_code=403, detail="Access denied to this conversation")

    message = await service.send_message(
        conversation_id=data.conversation_id,
        sender_id=current_user.id,
        content=data.content,
        message_type=data.message_type,
        media_url=data.media_url,
    )

    return MessageResponse.model_validate(message)


@router.post("/voice-note", status_code=status.HTTP_201_CREATED, summary="Send voice note")
async def send_voice_note(
    conversation_id: str,
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_approved_user),
    db: AsyncSession = Depends(get_db),
):
    """Upload and send a voice note in a conversation."""
    if file.content_type not in ["audio/mpeg", "audio/ogg", "audio/webm", "audio/wav"]:
        raise HTTPException(status_code=400, detail="Invalid audio format")

    content = await file.read()
    if len(content) > 5 * 1024 * 1024:  # 5MB limit
        raise HTTPException(status_code=413, detail="Voice note too large (max 5MB)")

    from app.services.storage import StorageService
    storage = StorageService()
    audio_url = await storage.upload_voice_note(
        user_id=str(current_user.id),
        content=content,
        content_type=file.content_type,
    )

    service = MessagingService(db)
    message = await service.send_message(
        conversation_id=conversation_id,
        sender_id=current_user.id,
        content=None,
        message_type="voice_note",
        media_url=audio_url,
    )

    return MessageResponse.model_validate(message)


@router.post("/mark-read", summary="Mark messages as read")
async def mark_messages_read(
    data: MarkReadRequest,
    current_user: User = Depends(get_current_approved_user),
    db: AsyncSession = Depends(get_db),
):
    """Mark specific messages as read."""
    service = MessagingService(db)
    await service.mark_messages_read(
        conversation_id=data.conversation_id,
        user_id=current_user.id,
        message_ids=data.message_ids,
    )
    return {"message": "Messages marked as read"}
