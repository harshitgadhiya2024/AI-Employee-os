"""Task Management Service entry point."""

from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from sqlalchemy import text

from .database import engine
from .models import Base
from .routers.projects import router as projects_router
from .routers.agents import router as agents_router
from .routers.tasks import router as tasks_router
from .routers.messages import router as messages_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
        await conn.execute(text("""
            ALTER TABLE projects
                ADD COLUMN IF NOT EXISTS description TEXT,
                ADD COLUMN IF NOT EXISTS setup_status VARCHAR(32) DEFAULT 'pending',
                ADD COLUMN IF NOT EXISTS workspace_path VARCHAR(500)
        """))
        await conn.execute(text("""
            ALTER TABLE tasks
                ADD COLUMN IF NOT EXISTS assigned_agent VARCHAR(50)
        """))
        await conn.execute(text("""
            CREATE TABLE IF NOT EXISTS task_messages (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
                org_id UUID NOT NULL,
                sender_type VARCHAR(20) NOT NULL,
                sender_name VARCHAR(100) NOT NULL,
                message_type VARCHAR(30) NOT NULL DEFAULT 'message',
                content TEXT NOT NULL,
                meta JSONB NOT NULL DEFAULT '{}',
                created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
            )
        """))
        await conn.execute(text(
            "CREATE INDEX IF NOT EXISTS ix_task_messages_task_id ON task_messages(task_id)"
        ))
    yield
    await engine.dispose()


app = FastAPI(title="AI Employee OS — Task Service", version="1.0.0", lifespan=lifespan)

app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

app.include_router(projects_router)
app.include_router(agents_router)
app.include_router(tasks_router)
app.include_router(messages_router)


@app.get("/health")
async def health():
    return {"status": "ok", "service": "task-service"}
