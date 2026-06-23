import uuid
from typing import Any, Literal, Optional
from pydantic import BaseModel


Channel = Literal["email", "slack", "in_app", "webhook"]


class EmailPayload(BaseModel):
    to: list[str]
    subject: str
    html: str
    text: Optional[str] = None


class SlackPayload(BaseModel):
    channel: Optional[str] = None
    text: str
    level: Literal["info", "success", "warning", "error"] = "info"


class WebhookPayload(BaseModel):
    url: str
    method: Literal["POST", "PUT"] = "POST"
    headers: dict[str, str] = {}
    body: dict[str, Any] = {}


class InAppPayload(BaseModel):
    user_id: str
    title: str
    body: str
    link: Optional[str] = None


class SendNotificationRequest(BaseModel):
    notification_id: Optional[uuid.UUID] = None
    task_id: Optional[uuid.UUID] = None
    channels: list[Channel]
    event: str                   # e.g. "task.completed", "agent.failed", "approval.requested"
    title: str
    body: str
    email: Optional[EmailPayload] = None
    slack: Optional[SlackPayload] = None
    webhook: Optional[WebhookPayload] = None
    in_app: Optional[InAppPayload] = None


class ChannelResult(BaseModel):
    channel: Channel
    ok: bool
    error: Optional[str] = None


class SendNotificationResponse(BaseModel):
    notification_id: uuid.UUID
    task_id: Optional[uuid.UUID] = None
    results: list[ChannelResult]
    overall_ok: bool
