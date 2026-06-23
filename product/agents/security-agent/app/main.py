"""Security Agent Service — Sam (Gemini gemini-3-pro via kie.ai)."""

from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .config import CLAUDE_MODEL
from .routers.security import router as security_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    yield


app = FastAPI(title="AI Employee OS — Security Agent (Sam)", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware, allow_origins=["*"], allow_credentials=True,
    allow_methods=["*"], allow_headers=["*"],
)

app.include_router(security_router)


@app.get("/health")
async def health():
    return {"status": "ok", "service": "security-agent", "model": CLAUDE_MODEL}
