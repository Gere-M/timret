"""
WebSocket connection manager for real-time messaging and presence.
"""
from typing import Dict, Optional, Set
from uuid import UUID

from fastapi import WebSocket
import structlog

logger = structlog.get_logger(__name__)


class ConnectionManager:
    """
    Manages active WebSocket connections.
    Tracks online users and routes messages to the correct socket.
    """

    def __init__(self):
        # user_id → WebSocket
        self.active_connections: Dict[str, WebSocket] = {}
        # conversation_id → set of user_ids
        self.conversation_subscribers: Dict[str, Set[str]] = {}

    async def connect(self, user_id: str, websocket: WebSocket) -> None:
        """Accept a new WebSocket connection for a user."""
        await websocket.accept()
        self.active_connections[user_id] = websocket
        logger.info("WebSocket connected", user_id=user_id)

    def disconnect(self, user_id: str) -> None:
        """Remove a disconnected user."""
        self.active_connections.pop(user_id, None)
        # Remove from all conversations
        for conversation_id in list(self.conversation_subscribers.keys()):
            self.conversation_subscribers[conversation_id].discard(user_id)
        logger.info("WebSocket disconnected", user_id=user_id)

    def subscribe_to_conversation(self, user_id: str, conversation_id: str) -> None:
        """Subscribe a user to a conversation's message stream."""
        if conversation_id not in self.conversation_subscribers:
            self.conversation_subscribers[conversation_id] = set()
        self.conversation_subscribers[conversation_id].add(user_id)

    async def send_to_user(self, user_id: str, message: dict) -> bool:
        """Send a message directly to a specific user."""
        websocket = self.active_connections.get(user_id)
        if websocket:
            try:
                await websocket.send_json(message)
                return True
            except Exception as e:
                logger.error(
                    "Failed to send WebSocket message",
                    user_id=user_id,
                    error=str(e),
                )
                self.disconnect(user_id)
        return False

    async def broadcast_to_conversation(
        self, conversation_id: str, message: dict, exclude_user_id: Optional[str] = None
    ) -> None:
        """Broadcast a message to all users in a conversation."""
        subscribers = self.conversation_subscribers.get(conversation_id, set())
        for user_id in subscribers:
            if user_id == exclude_user_id:
                continue
            await self.send_to_user(user_id, message)

    def is_online(self, user_id: str) -> bool:
        """Check if a user is currently connected."""
        return user_id in self.active_connections

    def get_online_users(self) -> list[str]:
        """Return list of currently connected user IDs."""
        return list(self.active_connections.keys())


# Global singleton
manager = ConnectionManager()
