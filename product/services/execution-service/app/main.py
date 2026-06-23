"""Execution Service — Docker sandbox runner."""

import os
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .routers.execute import router as execute_router
from .config import WORKSPACE_ROOT


@asynccontextmanager
async def lifespan(app: FastAPI):
    os.makedirs(WORKSPACE_ROOT, exist_ok=True)
    yield


app = FastAPI(
    title="AI Employee OS — Execution Service",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware, allow_origins=["*"], allow_credentials=True,
    allow_methods=["*"], allow_headers=["*"],
)

app.include_router(execute_router)


@app.get("/health")
async def health():
    return {"status": "ok", "service": "execution-service"}
