"""Auth Service entry point."""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .database import engine
from .models import Base
from .routers.auth import router as auth_router
from .routers.users import router as users_router
from .routers.superadmin import router as superadmin_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Tables already created by init.sql but ensure models are synced
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield
    await engine.dispose()


app = FastAPI(
    title="AI Employee OS — Auth Service",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(users_router)
app.include_router(superadmin_router)


@app.get("/health")
async def health():
    return {"status": "ok", "service": "auth-service"}
