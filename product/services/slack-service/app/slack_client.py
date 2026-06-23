"""Slack SDK wrapper with lazy initialisation (token may not be set at startup)."""

import asyncio
import logging
from slack_sdk import WebClient
from slack_sdk.errors import SlackApiError
from .config import SLACK_BOT_TOKEN, DEFAULT_CHANNEL

logger = logging.getLogger(__name__)

# Level → Slack color sidebar
_LEVEL_COLORS = {
    "success": "#36a64f",
    "info":    "#0078d4",
    "warning": "#ff9800",
    "error":   "#e01e5a",
}

_LEVEL_ICONS = {
    "success": ":white_check_mark:",
    "info":    ":information_source:",
    "warning": ":warning:",
    "error":   ":x:",
}


def _get_client() -> WebClient:
    if not SLACK_BOT_TOKEN:
        raise ValueError("SLACK_BOT_TOKEN is not configured. Add it to .env and restart the service.")
    return WebClient(token=SLACK_BOT_TOKEN)


async def send_message(channel: str | None, text: str, level: str = "info",
                       task_id: str | None = None, agent: str | None = None) -> dict:
    ch = channel or DEFAULT_CHANNEL

    context_parts = []
    if task_id:
        context_parts.append(f"Task: `{task_id}`")
    if agent:
        context_parts.append(f"Agent: *{agent}*")
    context_text = "  |  ".join(context_parts) if context_parts else ""

    icon = _LEVEL_ICONS.get(level, ":robot_face:")
    color = _LEVEL_COLORS.get(level, "#0078d4")

    blocks = [
        {
            "type": "section",
            "text": {"type": "mrkdwn", "text": f"{icon} {text}"},
        }
    ]
    if context_text:
        blocks.append({
            "type": "context",
            "elements": [{"type": "mrkdwn", "text": context_text}],
        })

    def _call() -> dict:
        client = _get_client()
        try:
            resp = client.chat_postMessage(
                channel=ch,
                text=text,
                attachments=[{"color": color, "blocks": blocks}],
            )
            return {"ok": True, "channel": ch, "ts": resp.get("ts")}
        except SlackApiError as e:
            logger.error("Slack send_message error: %s", e)
            return {"ok": False, "channel": ch, "error": str(e)}

    loop = asyncio.get_event_loop()
    return await loop.run_in_executor(None, _call)


async def send_approval(channel: str | None, task_id: str, title: str,
                        description: str, actions: list[str],
                        callback_url: str | None = None) -> dict:
    client = _get_client()
    ch = channel or DEFAULT_CHANNEL

    buttons = []
    for label in actions:
        style = "primary" if label.lower() == "approve" else ("danger" if label.lower() == "reject" else "default")
        buttons.append({
            "type": "button",
            "text": {"type": "plain_text", "text": label.capitalize()},
            "value": label.lower(),
            "action_id": f"approval_{label.lower()}_{task_id}",
            **({"style": style} if style != "default" else {}),
        })

    blocks = [
        {
            "type": "header",
            "text": {"type": "plain_text", "text": f":clipboard: Approval Required: {title}"},
        },
        {
            "type": "section",
            "text": {"type": "mrkdwn", "text": description},
        },
        {"type": "divider"},
        {
            "type": "context",
            "elements": [{"type": "mrkdwn", "text": f"Task ID: `{task_id}`"}],
        },
        {
            "type": "actions",
            "elements": buttons,
        },
    ]

    def _call() -> dict:
        client = _get_client()
        try:
            resp = client.chat_postMessage(
                channel=ch,
                text=f"Approval required: {title}",
                blocks=blocks,
            )
            return {"ok": True, "channel": ch, "ts": resp.get("ts")}
        except SlackApiError as e:
            logger.error("Slack send_approval error: %s", e)
            return {"ok": False, "channel": ch, "error": str(e)}

    loop = asyncio.get_event_loop()
    return await loop.run_in_executor(None, _call)
