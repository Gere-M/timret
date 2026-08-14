"""
Pydantic schemas for matching, interests, and relationship progress.
"""
from typing import List, Optional
from pydantic import BaseModel, Field


class MatchResponse(BaseModel):
    match_id: str
    matched_user_id: str
    profile: "ProfileMatchCard"
    total_score: float
    compatibility_percentage: int
    match_explanation: Optional[str]
    compatibility_highlights: List[str]
    computed_at: str

    class Config:
        from_attributes = True


class ProfileMatchCard(BaseModel):
    """Minimal profile shown in match browsing — respects privacy."""
    user_id: str
    display_name: str
    age: Optional[int]
    city: Optional[str]
    religion: Optional[str]
    education_level: Optional[str]
    profession: Optional[str]
    # Photo blurred until interest accepted
    profile_photo_url: Optional[str]
    photos_blurred: bool = True
    bio_preview: Optional[str]  # First 100 chars only

    class Config:
        from_attributes = True


class SendInterestRequest(BaseModel):
    receiver_id: str
    message: Optional[str] = Field(None, max_length=500)


class InterestResponse(BaseModel):
    id: str
    sender_id: str
    receiver_id: str
    status: str
    message: Optional[str]
    created_at: str
    expires_at: Optional[str]

    class Config:
        from_attributes = True


class RespondInterestRequest(BaseModel):
    interest_id: str
    accept: bool
    message: Optional[str] = Field(None, max_length=200)


class UpdateRelationshipStageRequest(BaseModel):
    user_b_id: str
    stage: str
    notes: Optional[str] = Field(None, max_length=500)


class MatchListResponse(BaseModel):
    matches: List[MatchResponse]
    total: int
    page: int
    page_size: int
    has_more: bool


class SendGiftRequest(BaseModel):
    receiver_id: str
    gift_type: str
    message: Optional[str] = Field(None, max_length=200)
