"""Notification Service — multi-channel delivery (email, Slack, in-app, webhook)."""

from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .config import RESEND_API_KEY
from .routers.notifications import router as notifications_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    yield


app = FastAPI(title="AI Employee OS — Notification Service", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware, allow_origins=["*"], allow_credentials=True,
    allow_methods=["*"], allow_headers=["*"],
)

app.include_router(notifications_router)


@app.get("/health")
async def health():
    return {
        "status": "ok",
        "service": "notification-service",
        "email_configured": bool(RESEND_API_KEY),
    }
