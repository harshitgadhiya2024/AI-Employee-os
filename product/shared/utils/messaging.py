"""RabbitMQ async messaging via aio-pika."""

from __future__ import annotations

import json
import os
from typing import Any, Callable, Optional

import aio_pika


_connection: Optional[aio_pika.abc.AbstractRobustConnection] = None


async def get_connection() -> aio_pika.abc.AbstractRobustConnection:
    global _connection
    if _connection is None or _connection.is_closed:
        url = os.getenv("RABBITMQ_URL", "amqp://aiemployee:aiemployee_secret@rabbitmq:5672/")
        _connection = await aio_pika.connect_robust(url)
    return _connection


async def publish(exchange: str, routing_key: str, message: dict) -> None:
    conn = await get_connection()
    async with conn.channel() as channel:
        exch = await channel.declare_exchange(exchange, aio_pika.ExchangeType.TOPIC, durable=True)
        await exch.publish(
            aio_pika.Message(
                body=json.dumps(message).encode(),
                content_type="application/json",
                delivery_mode=aio_pika.DeliveryMode.PERSISTENT,
            ),
            routing_key=routing_key,
        )


async def consume(
    exchange: str,
    queue_name: str,
    routing_key: str,
    callback: Callable[[dict], Any],
) -> None:
    conn = await get_connection()
    channel = await conn.channel()
    await channel.set_qos(prefetch_count=1)

    exch = await channel.declare_exchange(exchange, aio_pika.ExchangeType.TOPIC, durable=True)
    queue = await channel.declare_queue(queue_name, durable=True)
    await queue.bind(exch, routing_key)

    async with queue.iterator() as queue_iter:
        async for message in queue_iter:
            async with message.process():
                data = json.loads(message.body.decode())
                await callback(data)
