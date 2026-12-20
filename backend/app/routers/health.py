from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.database import get_db
from app.schemas.schemas import HealthOut
from app.services.ollama_service import ollama_service

router = APIRouter(prefix="/api", tags=["health"])


@router.get("/health", response_model=HealthOut)
async def health_check(db: AsyncSession = Depends(get_db)) -> HealthOut:
    postgres_connected = False
    try:
        await db.execute(text("SELECT 1"))
        postgres_connected = True
    except Exception:
        postgres_connected = False

    ollama_connected, models = await ollama_service.list_models()

    status_value = "ok" if (postgres_connected and ollama_connected) else "degraded"
    return HealthOut(
        status=status_value,
        service=settings.app_name,
        postgres_connected=postgres_connected,
        postgres_port=settings.effective_postgres_port,
        postgres_db=settings.postgres_db,
        ollama_connected=ollama_connected,
        ollama_url=settings.ollama_base_url,
        ollama_models_count=len(models),
    )
