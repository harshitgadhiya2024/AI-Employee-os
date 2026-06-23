import uuid
from typing import Any, Literal, Optional
from pydantic import BaseModel


class NotifyRequest(BaseModel):
    channel: Optional[str] = None   # defaults to DEFAULT_CHANNEL
    text: str
    task_id: Optional[uuid.UUID] = None
    agent: Optional[str] = None
    level: Literal["info", "success", "warning", "error"] = "info"


class NotifyResponse(BaseModel):
    ok: bool
    channel: str
    ts: Optional[str] = None   # Slack message timestamp
    error: Optional[str] = None


class ApprovalRequest(BaseModel):
    task_id: uuid.UUID
    title: str
    description: str
    channel: Optional[str] = None
    actions: list[str] = ["approve", "reject"]  # button labels
    callback_url: Optional[str] = None  # webhook to hit on user action


class ApprovalResponse(BaseModel):
    ok: bool
    channel: str
    ts: Optional[str] = None
    error: Optional[str] = None


class SlackEventPayload(BaseModel):
    """Incoming Slack event from Events API."""
    type: str
    challenge: Optional[str] = None    # for URL verification
    event: Optional[dict[str, Any]] = None
    payload: Optional[str] = None      # for interactive components


class InteractionPayload(BaseModel):
    """Interactive component callback (button clicks)."""
    type: str
    callback_id: Optional[str] = None
    actions: Optional[list[dict[str, Any]]] = None
    response_url: Optional[str] = None
    user: Optional[dict[str, Any]] = None
