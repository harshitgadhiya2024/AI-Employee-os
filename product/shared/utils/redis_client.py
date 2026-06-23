"""Shared Redis async client."""

from __future__ import annotations

import os
import json
from typing import Any, Optional

import redis.asyncio as aioredis

_redis: Optional[aioredis.Redis] = None


def get_redis() -> aioredis.Redis:
    global _redis
    if _redis is None:
        url = os.getenv("REDIS_URL", "redis://redis:6379/0")
        _redis = aioredis.from_url(url, decode_responses=True)
    return _redis


async def redis_set(key: str, value: Any, ttl: Optional[int] = None) -> None:
    r = get_redis()
    serialized = json.dumps(value) if not isinstance(value, str) else value
    if ttl:
        await r.setex(key, ttl, serialized)
    else:
        await r.set(key, serialized)


async def redis_get(key: str) -> Optional[Any]:
    r = get_redis()
    val = await r.get(key)
    if val is None:
        return None
    try:
        return json.loads(val)
    except (json.JSONDecodeError, TypeError):
        return val


async def redis_delete(key: str) -> None:
    r = get_redis()
    await r.delete(key)


async def redis_publish(channel: str, message: dict) -> None:
    r = get_redis()
    await r.publish(channel, json.dumps(message))


async def redis_subscribe(channel: str):
    r = get_redis()
    pubsub = r.pubsub()
    await pubsub.subscribe(channel)
    return pubsub
