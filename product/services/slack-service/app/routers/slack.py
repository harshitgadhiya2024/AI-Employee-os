"""Slack Service endpoints — notifications, approvals, event handling."""

import hashlib
import hmac
import json
import time
import urllib.parse

from fastapi import APIRouter, HTTPException, Request, Response

from ..config import SLACK_SIGNING_SECRET
from ..schemas import NotifyRequest, NotifyResponse, ApprovalRequest, ApprovalResponse
from ..slack_client import send_message, send_approval

router = APIRouter(prefix="/slack", tags=["slack"])


def _verify_signature(body: bytes, timestamp: str, signature: str) -> bool:
    """Verify Slack request signature to prevent spoofing."""
    if not SLACK_SIGNING_SECRET:
        return True  # skip verification in dev mode
    if abs(time.time() - int(timestamp)) > 300:
        return False
    sig_base = f"v0:{timestamp}:{body.decode()}"
    expected = "v0=" + hmac.new(
        SLACK_SIGNING_SECRET.encode(), sig_base.encode(), hashlib.sha256
    ).hexdigest()
    return hmac.compare_digest(expected, signature)


@router.post("/notify", response_model=NotifyResponse)
async def notify(body: NotifyRequest):
    """Send a notification message to a Slack channel."""
    ch = body.channel or "#ai-employee-os"
    try:
        result = await send_message(
            channel=body.channel,
            text=body.text,
            level=body.level,
            task_id=str(body.task_id) if body.task_id else None,
            agent=body.agent,
        )
    except ValueError as e:
        result = {"ok": False, "channel": ch, "error": str(e)}
    return NotifyResponse(**result)


@router.post("/approval", response_model=ApprovalResponse)
async def request_approval(body: ApprovalRequest):
    """Send an interactive approval message with action buttons."""
    ch = body.channel or "#ai-employee-os"
    try:
        result = await send_approval(
            channel=body.channel,
            task_id=str(body.task_id),
            title=body.title,
            description=body.description,
            actions=body.actions,
            callback_url=body.callback_url,
        )
    except ValueError as e:
        result = {"ok": False, "channel": ch, "error": str(e)}
    return ApprovalResponse(**result)


@router.post("/events")
async def slack_events(request: Request):
    """Handle incoming Slack Events API webhooks (URL verification + events)."""
    raw_body = await request.body()
    timestamp = request.headers.get("X-Slack-Request-Timestamp", "0")
    signature = request.headers.get("X-Slack-Signature", "")

    if not _verify_signature(raw_body, timestamp, signature):
        raise HTTPException(401, "Invalid Slack signature")

    # Handle both JSON events and form-encoded interactive payloads
    content_type = request.headers.get("content-type", "")
    if "application/x-www-form-urlencoded" in content_type:
        form = urllib.parse.parse_qs(raw_body.decode())
        payload_str = form.get("payload", ["{}"])[0]
        data = json.loads(payload_str)
    else:
        data = json.loads(raw_body)

    # Slack URL verification challenge
    if data.get("type") == "url_verification":
        return {"challenge": data.get("challenge")}

    # Interactive component callbacks (button clicks)
    if data.get("type") == "block_actions":
        actions = data.get("actions", [])
        for action in actions:
            action_id = action.get("action_id", "")
            value = action.get("value", "")
            user = data.get("user", {}).get("name", "unknown")
            # Fire-and-forget: log the action; real callback integration goes here
            import logging
            logging.getLogger(__name__).info(
                "Slack action: action_id=%s value=%s user=%s", action_id, value, user
            )
        return Response(status_code=200)

    # Regular events
    event = data.get("event", {})
    event_type = event.get("type", "")
    import logging
    logging.getLogger(__name__).info("Slack event received: type=%s", event_type)
    return Response(status_code=200)
