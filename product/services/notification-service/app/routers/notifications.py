"""Notification Service endpoints — multi-channel delivery."""

import asyncio
import uuid

from fastapi import APIRouter

from ..channels import send_email, send_slack, send_webhook, send_in_app, get_in_app_notifications
from ..schemas import (
    SendNotificationRequest, SendNotificationResponse, ChannelResult,
)

router = APIRouter(prefix="/notifications", tags=["notifications"])


@router.post("/send", response_model=SendNotificationResponse)
async def send(body: SendNotificationRequest):
    """Deliver a notification across one or more channels simultaneously."""
    notif_id = body.notification_id or uuid.uuid4()
    task_id_str = str(body.task_id) if body.task_id else None

    tasks = []
    for channel in body.channels:
        if channel == "email" and body.email:
            tasks.append(send_email(body.email, body.title))
        elif channel == "slack" and body.slack:
            tasks.append(send_slack(body.slack, body.title, task_id_str))
        elif channel == "webhook" and body.webhook:
            tasks.append(send_webhook(body.webhook, body.title, body.body, task_id_str))
        elif channel == "in_app" and body.in_app:
            tasks.append(send_in_app(body.in_app, body.event, task_id_str))
        else:
            tasks.append(_missing_channel(channel))

    results: list[ChannelResult] = await asyncio.gather(*tasks)
    return SendNotificationResponse(
        notification_id=notif_id,
        task_id=body.task_id,
        results=results,
        overall_ok=all(r.ok for r in results),
    )


@router.get("/in-app/{user_id}")
async def get_in_app(user_id: str):
    """Fetch in-app notifications for a user."""
    return {"user_id": user_id, "notifications": get_in_app_notifications(user_id)}


async def _missing_channel(channel: str) -> ChannelResult:
    return ChannelResult(channel=channel, ok=False, error=f"no payload provided for channel '{channel}'")
