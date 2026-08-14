"""
Authentication dependencies for FastAPI route protection.
Provides current_user injection and role-based access control.
"""
from typing import Optional
from uuid import UUID

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
import structlog

from app.core.database import get_db
from app.core.security import decode_token, TokenType
from app.core.redis import get_redis
from app.models.user import User, UserRole, UserStatus

logger = structlog.get_logger(__name__)

# Bearer token scheme
bearer_scheme = HTTPBearer(auto_error=False)


class AuthenticationError(HTTPException):
    def __init__(self, detail: str = "Could not validate credentials"):
        super().__init__(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=detail,
            headers={"WWW-Authenticate": "Bearer"},
        )


class PermissionError(HTTPException):
    def __init__(self, detail: str = "Insufficient permissions"):
        super().__init__(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=detail,
        )


async def get_token(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
) -> str:
    """Extract and validate Bearer token from Authorization header."""
    if not credentials or credentials.scheme.lower() != "bearer":
        raise AuthenticationError("No authentication token provided")
    return credentials.credentials


async def get_current_user(
    token: str = Depends(get_token),
    db: AsyncSession = Depends(get_db),
) -> User:
    """
    Decode JWT token and return the authenticated user.
    Raises 401 if token is invalid or user not found.
    """
    try:
        payload = decode_token(token)

        if payload.get("type") != TokenType.ACCESS:
            raise AuthenticationError("Invalid token type")

        user_id: str = payload.get("sub")
        if not user_id:
            raise AuthenticationError("Token missing subject")

    except JWTError as e:
        logger.warning("JWT validation failed", error=str(e))
        raise AuthenticationError("Invalid or expired token")

    # Check token blacklist (Redis)
    redis = await get_redis()
    is_blacklisted = await redis.exists(f"blacklist:{token}")
    if is_blacklisted:
        raise AuthenticationError("Token has been revoked")

    # Fetch user from database
    result = await db.execute(select(User).where(User.id == UUID(user_id)))
    user = result.scalar_one_or_none()

    if not user:
        raise AuthenticationError("User not found")

    return user


async def get_current_active_user(
    current_user: User = Depends(get_current_user),
) -> User:
    """Ensure user account is active (not suspended/banned)."""
    if current_user.status == UserStatus.SUSPENDED:
        raise PermissionError("Account suspended. Please contact support.")
    if current_user.status == UserStatus.BANNED:
        raise PermissionError("Account permanently banned.")
    if current_user.status == UserStatus.DEACTIVATED:
        raise PermissionError("Account deactivated.")
    return current_user


async def get_current_verified_user(
    current_user: User = Depends(get_current_active_user),
) -> User:
    """Ensure user has verified their phone number."""
    if not current_user.phone_verified:
        raise PermissionError("Phone number not verified.")
    return current_user


async def get_current_approved_user(
    current_user: User = Depends(get_current_verified_user),
) -> User:
    """Ensure user profile has been approved by admin."""
    if not current_user.profile_approved:
        raise PermissionError(
            "Profile pending approval. You'll be notified once approved."
        )
    return current_user


def require_role(*roles: UserRole):
    """
    Factory for role-based access control.

    Usage:
        @router.get("/admin/", dependencies=[Depends(require_role(UserRole.ADMIN))])
    """
    async def role_checker(
        current_user: User = Depends(get_current_active_user),
    ) -> User:
        if current_user.role not in roles:
            raise PermissionError(
                f"Required role: {[r.value for r in roles]}"
            )
        return current_user

    return role_checker


# Convenience dependencies
require_admin = require_role(UserRole.ADMIN)
require_moderator = require_role(UserRole.ADMIN, UserRole.MODERATOR)
require_matchmaker = require_role(UserRole.ADMIN, UserRole.MATCHMAKER)
