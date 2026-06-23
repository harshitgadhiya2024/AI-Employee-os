"""Sliding-window rate limiter backed by Redis."""

from __future__ import annotations

import time

import redis.asyncio as aioredis
from fastapi import HTTPException, Request

from .config import settings

_redis: aioredis.Redis | None = None


def _get_redis() -> aioredis.Redis:
    global _redis
    if _redis is None:
        _redis = aioredis.from_url(settings.REDIS_URL, decode_responses=True)
    return _redis


async def rate_limit(request: Request) -> None:
    """FastAPI dependency — raises 429 when the client exceeds RATE_LIMIT_PER_MINUTE."""
    r = _get_redis()
    client_ip = request.client.host if request.client else "unknown"
    key = f"rl:{client_ip}"
    now = int(time.time())
    window = 60

    pipe = r.pipeline()
    pipe.zadd(key, {str(now): now})
    pipe.zremrangebyscore(key, 0, now - window)
    pipe.zcard(key)
    pipe.expire(key, window)
    results = await pipe.execute()

    count = results[2]
    if count > settings.RATE_LIMIT_PER_MINUTE:
        raise HTTPException(
            status_code=429,
            detail=f"Rate limit exceeded. Max {settings.RATE_LIMIT_PER_MINUTE} requests/minute.",
            headers={"Retry-After": "60"},
        )
