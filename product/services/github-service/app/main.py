"""GitHub Integration Service entry point."""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from .database import engine
from .models import Base
from .routers.installations import router as installations_router
from .routers.oauth import router as oauth_router
from .routers.repos import router as repos_router


async def _migrate(conn):
    """Align schema with OAuth-only GitHub models."""
    await conn.execute(text("""
        ALTER TABLE github_installations
            ADD COLUMN IF NOT EXISTS github_user_id INTEGER,
            ADD COLUMN IF NOT EXISTS refresh_token TEXT
    """))
    await conn.execute(text("""
        ALTER TABLE github_repos
            ADD COLUMN IF NOT EXISTS github_user_id INTEGER
    """))
    # Legacy GitHub App column — OAuth flow does not use installation_id.
    await conn.execute(text("""
        ALTER TABLE github_repos
            DROP COLUMN IF EXISTS installation_id
    """))


@asynccontextmanager
async def lifespan(app: FastAPI):
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
        await _migrate(conn)
    yield
    await engine.dispose()


app = FastAPI(title="AI Employee OS — GitHub Service", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(installations_router)
app.include_router(oauth_router)
app.include_router(repos_router)


@app.get("/health")
async def health():
    return {"status": "ok", "service": "github-service"}
