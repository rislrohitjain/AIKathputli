from contextlib import asynccontextmanager
import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.core.database import AsyncSessionLocal
from app.routers import admin, auth, health, stage, ws_stage
from app.services.seed import ensure_tables_exist, seed_database

logger = logging.getLogger("aikatputli")


@asynccontextmanager
async def lifespan(_: FastAPI):
    try:
        await ensure_tables_exist()
        async with AsyncSessionLocal() as db:
            await seed_database(db)
        logger.info(
            "PostgreSQL tables verified and seeded on %s:%s/%s",
            settings.postgres_host,
            settings.effective_postgres_port,
            settings.postgres_db,
        )
    except Exception as exc:
        logger.warning("Startup DB init/seed skipped or failed: %s", exc)
    yield


app = FastAPI(
    title=settings.app_name,
    version="1.0.0",
    description="Real-time Rajasthani digital puppet show with MediaPipe hand tracking, Hardik Ollama AI, and PostgreSQL telemetry.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router)
app.include_router(auth.router)
app.include_router(stage.router)
app.include_router(admin.router)
app.include_router(ws_stage.router)
