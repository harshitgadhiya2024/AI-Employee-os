"""Individual notification channel handlers."""

import asyncio
import logging

import httpx
import resend

from .config import RESEND_API_KEY, FROM_EMAIL, SLACK_SERVICE_URL
from .schemas import EmailPayload, SlackPayload, WebhookPayload, InAppPayload, ChannelResult

logger = logging.getLogger(__name__)

# In-memory store for in-app notifications (replace with Redis/DB in production)
_in_app_store: list[dict] = []


async def send_email(payload: EmailPayload, title: str) -> ChannelResult:
    if not RESEND_API_KEY:
        return ChannelResult(channel="email", ok=False, error="RESEND_API_KEY not configured")

    def _call():
        resend.api_key = RESEND_API_KEY
        params: resend.Emails.SendParams = {
            "from": FROM_EMAIL,
            "to": payload.to,
            "subject": payload.subject,
            "html": payload.html,
        }
        if payload.text:
            params["text"] = payload.text
        return resend.Emails.send(params)

    try:
        loop = asyncio.get_event_loop()
        await loop.run_in_executor(None, _call)
        return ChannelResult(channel="email", ok=True)
    except Exception as e:
        logger.error("Email send error: %s", e)
        return ChannelResult(channel="email", ok=False, error=str(e))


async def send_slack(payload: SlackPayload, title: str, task_id: str | None = None) -> ChannelResult:
    try:
        async with httpx.AsyncClient(timeout=15) as client:
            r = await client.post(f"{SLACK_SERVICE_URL}/slack/notify", json={
                "channel": payload.channel,
                "text": f"*{title}*\n{payload.text}",
                "level": payload.level,
                "task_id": task_id,
            })
            data = r.json()
            if data.get("ok"):
                return ChannelResult(channel="slack", ok=True)
            return ChannelResult(channel="slack", ok=False, error=data.get("error", "unknown"))
    except Exception as e:
        logger.error("Slack channel error: %s", e)
        return ChannelResult(channel="slack", ok=False, error=str(e))


async def send_webhook(payload: WebhookPayload, title: str, body: str,
                       task_id: str | None = None) -> ChannelResult:
    try:
        headers = {"Content-Type": "application/json", **payload.headers}
        data = {**payload.body, "title": title, "body": body}
        if task_id:
            data["task_id"] = task_id
        async with httpx.AsyncClient(timeout=15) as client:
            r = await client.request(payload.method, payload.url, headers=headers, json=data)
            if r.status_code < 400:
                return ChannelResult(channel="webhook", ok=True)
            return ChannelResult(channel="webhook", ok=False, error=f"HTTP {r.status_code}")
    except Exception as e:
        logger.error("Webhook send error: %s", e)
        return ChannelResult(channel="webhook", ok=False, error=str(e))


async def send_in_app(payload: InAppPayload, event: str, task_id: str | None = None) -> ChannelResult:
    _in_app_store.append({
        "user_id": payload.user_id,
        "title": payload.title,
        "body": payload.body,
        "link": payload.link,
        "event": event,
        "task_id": task_id,
        "read": False,
    })
    return ChannelResult(channel="in_app", ok=True)


def get_in_app_notifications(user_id: str) -> list[dict]:
    return [n for n in _in_app_store if n["user_id"] == user_id]
