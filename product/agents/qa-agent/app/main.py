"""QA Agent Service — Quinn (Claude claude-sonnet-4-6 via kie.ai)."""

from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .config import CLAUDE_MODEL
from .routers.qa import router as qa_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    yield


app = FastAPI(title="AI Employee OS — QA Agent (Quinn)", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware, allow_origins=["*"], allow_credentials=True,
    allow_methods=["*"], allow_headers=["*"],
)

app.include_router(qa_router)


@app.get("/health")
async def health():
    return {"status": "ok", "service": "qa-agent", "model": CLAUDE_MODEL}
