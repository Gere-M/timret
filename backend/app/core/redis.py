"""
Redis client — uses fakeredis for local dev (no Redis install needed),
real redis.asyncio for staging/production.
"""
from typing import Any, Optional
import json
import structlog

from app.core.config import settings

logger = structlog.get_logger(__name__)

_redis_client: Optional[Any] = None


async def get_redis() -> Any:
    """
    Return Redis client.
    Uses fakeredis when REDIS_URL starts with 'fakeredis://' so the app
    runs in development with zero external dependencies.
    """
    global _redis_client
    if _redis_client is not None:
        return _redis_client

    if settings.REDIS_URL.startswith("fakeredis"):
        # In-memory fake Redis — perfect for development
        import fakeredis.aioredis as fakeredis
        _redis_client = fakeredis.FakeRedis(decode_responses=True)
        logger.info("Using fakeredis (in-memory) — no Redis server needed")
    else:
        import redis.asyncio as aioredis
        _redis_client = aioredis.from_url(
            settings.REDIS_URL,
            encoding="utf-8",
            decode_responses=True,
            max_connections=20,
        )
        logger.info("Connected to Redis", url=settings.REDIS_URL)

    return _redis_client


async def close_redis() -> None:
    global _redis_client
    if _redis_client:
        try:
            await _redis_client.aclose()
        except Exception:
            pass
        _redis_client = None
        logger.info("Redis connection closed")


class CacheService:
    """High-level cache operations with JSON serialisation."""

    def __init__(self, redis: Any):
        self.redis = redis

    async def get(self, key: str) -> Optional[Any]:
        value = await self.redis.get(key)
        if value:
            try:
                return json.loads(value)
            except (json.JSONDecodeError, TypeError):
                return value
        return None

    async def set(self, key: str, value: Any, ttl: int = settings.REDIS_CACHE_TTL) -> None:
        await self.redis.setex(key, ttl, json.dumps(value, default=str))

    async def delete(self, key: str) -> None:
        await self.redis.delete(key)

    async def delete_pattern(self, pattern: str) -> None:
        keys = await self.redis.keys(pattern)
        if keys:
            await self.redis.delete(*keys)

    async def exists(self, key: str) -> bool:
        return bool(await self.redis.exists(key))

    async def increment(self, key: str, ttl: Optional[int] = None) -> int:
        count = await self.redis.incr(key)
        if ttl and count == 1:
            await self.redis.expire(key, ttl)
        return count


class RateLimiter:
    """Sliding window rate limiter — works with both real and fake Redis."""

    def __init__(self, redis: Any):
        self.redis = redis

    async def is_allowed(self, identifier: str, limit: int, window_seconds: int = 60) -> tuple[bool, int]:
        key = f"rate_limit:{identifier}"
        current = await self.redis.incr(key)
        if current == 1:
            await self.redis.expire(key, window_seconds)
        remaining = max(0, limit - current)
        return current <= limit, remaining

    async def block_user(self, user_id: str, duration_minutes: int) -> None:
        await self.redis.setex(f"blocked:{user_id}", duration_minutes * 60, "1")

    async def is_blocked(self, user_id: str) -> bool:
        return bool(await self.redis.exists(f"blocked:{user_id}"))


async def get_cache(redis: Any = None) -> CacheService:
    if redis is None:
        redis = await get_redis()
    return CacheService(redis)


async def get_rate_limiter(redis: Any = None) -> RateLimiter:
    if redis is None:
        redis = await get_redis()
    return RateLimiter(redis)
