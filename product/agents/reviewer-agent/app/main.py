"""Code Reviewer Agent Service — Rex (Claude via kie.ai)."""

from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .config import CLAUDE_MODEL
from .routers.review import router as review_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    yield


app = FastAPI(title="AI Employee OS — Code Reviewer Agent (Rex)", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware, allow_origins=["*"], allow_credentials=True,
    allow_methods=["*"], allow_headers=["*"],
)

app.include_router(review_router)


@app.get("/health")
async def health():
    return {"status": "ok", "service": "reviewer-agent", "model": CLAUDE_MODEL}
