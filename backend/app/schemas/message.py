"""
Pydantic schemas for messaging system.
"""
from typing import List, Optional
from pydantic import BaseModel, Field


class SendMessageRequest(BaseModel):
    conversation_id: str
    content: Optional[str] = Field(None, max_length=2000)
    message_type: str = "text"
    media_url: Optional[str] = None


class MessageResponse(BaseModel):
    id: str
    conversation_id: str
    sender_id: str
    message_type: str
    content: Optional[str]
    media_url: Optional[str]
    status: str
    created_at: str
    read_at: Optional[str]

    class Config:
        from_attributes = True


class ConversationResponse(BaseModel):
    id: str
    participants: List[dict]
    last_message_at: Optional[str]
    last_message_preview: Optional[str]
    unread_count: int
    is_active: bool

    class Config:
        from_attributes = True


class ConversationListResponse(BaseModel):
    conversations: List[ConversationResponse]
    total: int


class MarkReadRequest(BaseModel):
    conversation_id: str
    message_ids: List[str]
