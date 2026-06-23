"""Supervisor Agent Service — orchestrator for AI Employee OS."""

from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .config import CLAUDE_MODEL
from .routers.supervisor import router as supervisor_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    yield


app = FastAPI(title="AI Employee OS — Supervisor Agent", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware, allow_origins=["*"], allow_credentials=True,
    allow_methods=["*"], allow_headers=["*"],
)

app.include_router(supervisor_router)


@app.get("/health")
async def health():
    return {"status": "ok", "service": "supervisor", "model": CLAUDE_MODEL}
