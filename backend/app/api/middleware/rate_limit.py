"""
Rate limiting middleware using Redis.
Protects endpoints from abuse and brute-force attacks.
"""
from typing import Callable, Optional
from fastapi import Request, Response, HTTPException, status
from fastapi.routing import APIRoute
import structlog

from app.core.redis import get_redis
from app.core.config import settings

logger = structlog.get_logger(__name__)


class RateLimitExceeded(HTTPException):
    def __init__(self, retry_after: int = 60):
        super().__init__(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"Rate limit exceeded. Retry after {retry_after} seconds.",
            headers={"Retry-After": str(retry_after)},
        )


async def get_client_identifier(request: Request) -> str:
    """
    Get unique identifier for rate limiting.
    Uses user ID if authenticated, otherwise client IP.
    """
    # Check if user is in request state (set by auth middleware)
    user = getattr(request.state, "user", None)
    if user:
        return f"user:{user.id}"

    # Fall back to IP address
    forwarded_for = request.headers.get("X-Forwarded-For")
    if forwarded_for:
        ip = forwarded_for.split(",")[0].strip()
    else:
        ip = request.client.host if request.client else "unknown"

    return f"ip:{ip}"


def rate_limit(
    requests_per_minute: int = settings.RATE_LIMIT_PER_MINUTE,
    window_seconds: int = 60,
):
    """
    Decorator factory for rate limiting individual endpoints.

    Usage:
        @router.post("/login")
        @rate_limit(requests_per_minute=10)
        async def login(...):
    """
    async def dependency(request: Request) -> None:
        redis = await get_redis()
        identifier = await get_client_identifier(request)
        key = f"rate_limit:{request.url.path}:{identifier}"

        current = await redis.incr(key)
        if current == 1:
            await redis.expire(key, window_seconds)

        if current > requests_per_minute:
            ttl = await redis.ttl(key)
            logger.warning(
                "Rate limit exceeded",
                identifier=identifier,
                path=request.url.path,
                count=current,
            )
            raise RateLimitExceeded(retry_after=ttl)

        # Add rate limit headers to response
        request.state.rate_limit_remaining = max(0, requests_per_minute - current)
        request.state.rate_limit_reset = window_seconds

    return dependency
