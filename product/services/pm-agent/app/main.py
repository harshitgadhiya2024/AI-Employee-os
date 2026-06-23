"""PM Agent Service entry point."""

from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .config import CLAUDE_MODEL
from .routers.agent import router as agent_router
from .poller import start_poller, stop_poller


@asynccontextmanager
async def lifespan(app: FastAPI):
    start_poller()
    yield
    stop_poller()


app = FastAPI(title="AI Employee OS — PM Agent (Petra)", version="2.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware, allow_origins=["*"], allow_credentials=True,
    allow_methods=["*"], allow_headers=["*"],
)

app.include_router(agent_router)


@app.get("/health")
async def health():
    return {"status": "ok", "service": "pm-agent", "model": CLAUDE_MODEL}
