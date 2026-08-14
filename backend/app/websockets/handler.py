"""
WebSocket endpoint handler for real-time chat.
Handles incoming messages, typing indicators, and read receipts.
"""
from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession
import structlog

from app.core.database import get_db
from app.core.security import decode_token, TokenType
from app.websockets.manager import manager
from app.services.messaging import MessagingService
from app.models.user import User, UserStatus
from sqlalchemy import select
from uuid import UUID

logger = structlog.get_logger(__name__)
ws_router = APIRouter()


@ws_router.websocket("/ws/{token}")
async def websocket_endpoint(
    websocket: WebSocket,
    token: str,
    db: AsyncSession = Depends(get_db),
):
    """
    WebSocket endpoint for real-time messaging.

    Client sends:
        { "type": "subscribe", "conversation_id": "..." }
        { "type": "message", "conversation_id": "...", "content": "..." }
        { "type": "typing", "conversation_id": "...", "is_typing": true }
        { "type": "read", "conversation_id": "...", "message_ids": [...] }
        { "type": "ping" }

    Server sends:
        { "type": "message", "data": {...} }
        { "type": "typing", "user_id": "...", "is_typing": true }
        { "type": "read_receipt", "message_ids": [...] }
        { "type": "presence", "user_id": "...", "is_online": true }
        { "type": "pong" }
        { "type": "error", "message": "..." }
    """
    # Authenticate token before accepting connection
    try:
        payload = decode_token(token)
        if payload.get("type") != TokenType.ACCESS:
            await websocket.close(code=4001, reason="Invalid token type")
            return
        user_id = payload.get("sub")
    except Exception:
        await websocket.close(code=4001, reason="Invalid token")
        return

    # Get user from database
    result = await db.execute(select(User).where(User.id == UUID(user_id)))
    user = result.scalar_one_or_none()

    if not user or user.status not in [UserStatus.ACTIVE]:
        await websocket.close(code=4003, reason="User not authorized")
        return

    # Connect and update presence
    await manager.connect(user_id, websocket)
    user.is_online = True
    await db.commit()

    # Notify user's conversation partners they are online
    await _broadcast_presence(user_id, True, db)

    messaging_service = MessagingService(db)

    try:
        while True:
            data = await websocket.receive_json()
            msg_type = data.get("type")

            if msg_type == "ping":
                await websocket.send_json({"type": "pong"})

            elif msg_type == "subscribe":
                conversation_id = data.get("conversation_id")
                if conversation_id:
                    is_participant = await messaging_service.verify_participant(
                        conversation_id=conversation_id,
                        user_id=UUID(user_id),
                    )
                    if is_participant:
                        manager.subscribe_to_conversation(user_id, conversation_id)
                        await websocket.send_json({
                            "type": "subscribed",
                            "conversation_id": conversation_id,
                        })

            elif msg_type == "message":
                conversation_id = data.get("conversation_id")
                content = data.get("content", "").strip()

                if not conversation_id or not content:
                    await websocket.send_json({
                        "type": "error", "message": "Missing conversation_id or content"
                    })
                    continue

                is_participant = await messaging_service.verify_participant(
                    conversation_id=conversation_id,
                    user_id=UUID(user_id),
                )
                if not is_participant:
                    await websocket.send_json({
                        "type": "error", "message": "Not a participant"
                    })
                    continue

                message = await messaging_service.send_message(
                    conversation_id=conversation_id,
                    sender_id=UUID(user_id),
                    content=content,
                    message_type="text",
                )

                message_data = {
                    "type": "message",
                    "data": {
                        "id": str(message.id),
                        "conversation_id": conversation_id,
                        "sender_id": user_id,
                        "content": content,
                        "message_type": "text",
                        "status": "sent",
                        "created_at": message.created_at.isoformat(),
                    }
                }

                # Send confirmation to sender
                await websocket.send_json(message_data)
                # Broadcast to other participants
                await manager.broadcast_to_conversation(
                    conversation_id=conversation_id,
                    message=message_data,
                    exclude_user_id=user_id,
                )

            elif msg_type == "typing":
                conversation_id = data.get("conversation_id")
                is_typing = data.get("is_typing", False)
                if conversation_id:
                    await manager.broadcast_to_conversation(
                        conversation_id=conversation_id,
                        message={
                            "type": "typing",
                            "user_id": user_id,
                            "conversation_id": conversation_id,
                            "is_typing": is_typing,
                        },
                        exclude_user_id=user_id,
                    )

            elif msg_type == "read":
                conversation_id = data.get("conversation_id")
                message_ids = data.get("message_ids", [])
                if conversation_id and message_ids:
                    await messaging_service.mark_messages_read(
                        conversation_id=conversation_id,
                        user_id=UUID(user_id),
                        message_ids=message_ids,
                    )
                    await manager.broadcast_to_conversation(
                        conversation_id=conversation_id,
                        message={
                            "type": "read_receipt",
                            "user_id": user_id,
                            "message_ids": message_ids,
                        },
                        exclude_user_id=user_id,
                    )

    except WebSocketDisconnect:
        logger.info("WebSocket disconnected", user_id=user_id)
    except Exception as e:
        logger.error("WebSocket error", user_id=user_id, error=str(e))
    finally:
        manager.disconnect(user_id)
        user.is_online = False
        await db.commit()
        await _broadcast_presence(user_id, False, db)


async def _broadcast_presence(user_id: str, is_online: bool, db: AsyncSession) -> None:
    """Notify conversation partners of presence change."""
    result = await db.execute(
        select(User).where(User.id == UUID(user_id))
    )
    user = result.scalar_one_or_none()
    if not user:
        return

    presence_msg = {"type": "presence", "user_id": user_id, "is_online": is_online}
    for conv in user.conversations:
        await manager.broadcast_to_conversation(
            conversation_id=str(conv.id),
            message=presence_msg,
            exclude_user_id=user_id,
        )
