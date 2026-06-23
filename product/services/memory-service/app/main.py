"""Memory Service entry point."""

from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .database import engine
from .models import Base
from .qdrant_client import ensure_collections
from .routers.memories import router as memories_router
from .routers.codebase import router as codebase_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    await ensure_collections()
    yield
    await engine.dispose()


app = FastAPI(title="AI Employee OS — Memory Service", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(memories_router)
app.include_router(codebase_router)


@app.get("/health")
async def health():
    return {"status": "ok", "service": "memory-service"}
