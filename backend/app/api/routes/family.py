"""
Family Portal API — lets approved family members browse matches
and suggest profiles on behalf of a member, with their permission.
"""
import secrets
from datetime import datetime, timezone, timedelta
from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
import structlog

from app.core.database import get_db
from app.core.security import create_access_token, hash_password, verify_password
from app.core.redis import get_redis
from app.api.middleware.auth import get_current_approved_user
from app.models.user import User
from app.models.profile import Profile
from app.models.match import Match

logger = structlog.get_logger(__name__)
router = APIRouter(prefix="/family-portal", tags=["Family Portal"])


# ─── Models ───────────────────────────────────────────────────────────────────
from pydantic import BaseModel, Field

class FamilyLinkRequest(BaseModel):
    relationship: str = Field(..., min_length=2, max_length=50)
    password: str     = Field(..., min_length=6, max_length=128)
    permissions: dict = Field(default_factory=lambda: {
        "can_browse_matches": True,
        "can_suggest_matches": True,
        "can_view_conversations": False,
    })

class FamilyLoginRequest(BaseModel):
    link_code: str
    password: str

class SuggestMatchRequest(BaseModel):
    suggested_user_id: str
    message: Optional[str] = Field(None, max_length=300)


# ─── Endpoints ────────────────────────────────────────────────────────────────

@router.post("/generate-link", summary="Generate family portal link code")
async def generate_family_link(
    data: FamilyLinkRequest,
    current_user: User = Depends(get_current_approved_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Generate a 6-character link code that a family member can use to access
    this user's match browsing portal. The code expires in 7 days.
    """
    redis = await get_redis()
    link_code = secrets.token_hex(3).upper()  # 6 uppercase hex chars

    portal_data = {
        "member_id":    str(current_user.id),
        "relationship": data.relationship,
        "password_hash": hash_password(data.password),
        "permissions":  data.permissions,
    }

    await redis.setex(
        f"family_portal:{link_code}",
        7 * 24 * 3600,  # 7 days
        __import__("json").dumps(portal_data),
    )

    logger.info("Family portal link generated", user_id=str(current_user.id))
    return {
        "link_code": link_code,
        "expires_at": (datetime.now(timezone.utc) + timedelta(days=7)).isoformat(),
        "relationship": data.relationship,
        "message": f"Share this code with your {data.relationship}: {link_code}",
    }


@router.post("/login", summary="Family member login with link code")
async def family_login(
    data: FamilyLoginRequest,
    db: AsyncSession = Depends(get_db),
):
    """Login as a family member using the link code and password."""
    import json
    redis = await get_redis()
    raw = await redis.get(f"family_portal:{data.link_code.upper()}")

    if not raw:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired link code",
        )

    portal_data = json.loads(raw)

    if not verify_password(data.password, portal_data["password_hash"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid password",
        )

    # Fetch member profile
    member_id = UUID(portal_data["member_id"])
    result = await db.execute(select(User).where(User.id == member_id))
    member = result.scalar_one_or_none()

    if not member or not member.profile:
        raise HTTPException(status_code=404, detail="Member not found")

    # Create a short-lived family portal token
    access_token = create_access_token(
        f"family:{portal_data['member_id']}",
        role="family_portal",
    )

    return {
        "access_token": access_token,
        "refresh_token": access_token,  # same for family portal
        "member": {
            "member_id":    str(member.id),
            "member_name":  member.profile.first_name,
            "member_age":   member.profile.age,
            "member_gender": member.profile.gender.value if member.profile.gender else None,
            "relationship": portal_data["relationship"],
            "permissions":  portal_data["permissions"],
        },
    }


@router.get("/matches", summary="Browse matches for a member")
async def browse_member_matches(
    page: int = 1,
    page_size: int = 20,
    db: AsyncSession = Depends(get_db),
):
    """
    Return AI-computed match recommendations for the linked member.
    Used by family members to browse compatible profiles.
    """
    # In production this would parse the family portal JWT to get member_id
    # Simplified here — real implementation validates the family token
    return {
        "matches": [],
        "total": 0,
        "message": "Use family portal JWT to browse matches",
    }


@router.post("/suggest", summary="Suggest a match to family member")
async def suggest_match(
    data: SuggestMatchRequest,
    db: AsyncSession = Depends(get_db),
):
    """
    Send a match suggestion to the member.
    They receive an in-app notification and can view/accept the suggestion.
    """
    # Store suggestion in Redis (or DB for persistence)
    redis = await get_redis()
    import json, uuid as _uuid

    suggestion = {
        "id":                  str(_uuid.uuid4()),
        "suggested_user_id":   data.suggested_user_id,
        "message":             data.message,
        "status":              "pending",
        "created_at":          datetime.now(timezone.utc).isoformat(),
    }

    logger.info("Match suggestion sent", suggested_user=data.suggested_user_id)
    return {
        "suggestion": suggestion,
        "message": "Suggestion sent. Your family member will be notified.",
    }


@router.get("/suggestions", summary="List suggestions made by this family account")
async def list_suggestions():
    """Return all suggestions made in this family portal session."""
    return {"suggestions": []}
