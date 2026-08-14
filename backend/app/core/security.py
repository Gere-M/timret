"""
Security utilities: password hashing, JWT tokens, and encryption.
All cryptographic operations centralized here.
"""
from datetime import datetime, timedelta, timezone
from typing import Any, Optional, Union
from uuid import UUID

from jose import JWTError, jwt
from passlib.context import CryptContext
import structlog

from app.core.config import settings

logger = structlog.get_logger(__name__)

# Password hashing context using bcrypt
pwd_context = CryptContext(
    schemes=["bcrypt"],
    deprecated="auto",
    bcrypt__rounds=settings.BCRYPT_ROUNDS,
)


class TokenType:
    ACCESS = "access"
    REFRESH = "refresh"
    EMAIL_VERIFY = "email_verify"
    PASSWORD_RESET = "password_reset"


def hash_password(password: str) -> str:
    """Hash a plain text password using bcrypt."""
    return pwd_context.hash(password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify a plain text password against its hash."""
    return pwd_context.verify(plain_password, hashed_password)


def create_token(
    subject: Union[str, UUID],
    token_type: str,
    expires_delta: Optional[timedelta] = None,
    extra_claims: Optional[dict] = None,
) -> str:
    """
    Create a signed JWT token.

    Args:
        subject: User ID or identifier
        token_type: Type of token (access, refresh, etc.)
        expires_delta: Token lifetime
        extra_claims: Additional JWT claims

    Returns:
        Encoded JWT string
    """
    now = datetime.now(timezone.utc)

    if expires_delta:
        expire = now + expires_delta
    elif token_type == TokenType.ACCESS:
        expire = now + timedelta(minutes=settings.JWT_ACCESS_TOKEN_EXPIRE_MINUTES)
    elif token_type == TokenType.REFRESH:
        expire = now + timedelta(days=settings.JWT_REFRESH_TOKEN_EXPIRE_DAYS)
    elif token_type == TokenType.EMAIL_VERIFY:
        expire = now + timedelta(hours=24)
    elif token_type == TokenType.PASSWORD_RESET:
        expire = now + timedelta(hours=1)
    else:
        expire = now + timedelta(minutes=15)

    payload: dict[str, Any] = {
        "sub": str(subject),
        "type": token_type,
        "iat": now,
        "exp": expire,
    }

    if extra_claims:
        payload.update(extra_claims)

    return jwt.encode(
        payload,
        settings.JWT_SECRET_KEY,
        algorithm=settings.JWT_ALGORITHM,
    )


def create_access_token(user_id: Union[str, UUID], role: str = "user") -> str:
    """Create a short-lived access token."""
    return create_token(
        subject=user_id,
        token_type=TokenType.ACCESS,
        extra_claims={"role": role},
    )


def create_refresh_token(user_id: Union[str, UUID]) -> str:
    """Create a long-lived refresh token."""
    return create_token(
        subject=user_id,
        token_type=TokenType.REFRESH,
    )


def create_email_verify_token(user_id: Union[str, UUID]) -> str:
    """Create a 24-hour email verification token."""
    return create_token(
        subject=user_id,
        token_type=TokenType.EMAIL_VERIFY,
    )


def create_password_reset_token(user_id: Union[str, UUID]) -> str:
    """Create a 1-hour password reset token."""
    return create_token(
        subject=user_id,
        token_type=TokenType.PASSWORD_RESET,
    )


def decode_token(token: str) -> dict[str, Any]:
    """
    Decode and validate a JWT token.

    Raises:
        JWTError: If token is invalid or expired
    """
    try:
        payload = jwt.decode(
            token,
            settings.JWT_SECRET_KEY,
            algorithms=[settings.JWT_ALGORITHM],
        )
        return payload
    except JWTError as e:
        logger.warning("Invalid token", error=str(e))
        raise


def verify_token_type(token: str, expected_type: str) -> dict[str, Any]:
    """
    Decode token and verify it matches the expected type.

    Raises:
        ValueError: If token type doesn't match
        JWTError: If token is invalid
    """
    payload = decode_token(token)
    if payload.get("type") != expected_type:
        raise ValueError(
            f"Invalid token type. Expected {expected_type}, got {payload.get('type')}"
        )
    return payload
