from datetime import datetime, timezone
import logging

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.database import get_db
from app.models.entities import AIConfig, CulturalQuiz
from app.schemas.schemas import CulturalQuizOut, StageConfigOut
from app.services.ollama_service import ollama_service
from app.services.seed import SAMPLE_QUIZZES

logger = logging.getLogger("aikatputli.stage")
router = APIRouter(prefix="/api/stage", tags=["stage"])


@router.get("/config", response_model=StageConfigOut)
async def get_stage_config(db: AsyncSession = Depends(get_db)) -> StageConfigOut:
    cfg = None
    quizzes: list[CulturalQuizOut] = []
    try:
        cfg_result = await db.execute(select(AIConfig).order_by(AIConfig.id.asc()).limit(1))
        cfg = cfg_result.scalar_one_or_none()

        quiz_result = await db.execute(
            select(CulturalQuiz)
            .where(CulturalQuiz.is_active.is_(True))
            .order_by(CulturalQuiz.id.asc())
        )
        quizzes = [CulturalQuizOut.model_validate(q) for q in quiz_result.scalars().all()]
    except Exception as exc:
        logger.warning("Falling back to default stage config (DB unavailable: %s)", exc)
        now = datetime.now(timezone.utc)
        quizzes = [
            CulturalQuizOut(
                id=idx + 1,
                question_hi_en=q["question_hi_en"],
                options_json=q["options_json"],
                correct_option=q["correct_option"],
                explanation=q["explanation"],
                is_active=q["is_active"],
                created_at=now,
            )
            for idx, q in enumerate(SAMPLE_QUIZZES)
        ]

    ollama_connected, _ = await ollama_service.list_models()

    return StageConfigOut(
        display_name=cfg.display_name if cfg else settings.default_ai_display_name,
        active_model=cfg.active_model if cfg else settings.default_ollama_model,
        temperature=cfg.temperature if cfg else settings.default_temperature,
        ollama_connected=ollama_connected,
        quizzes=quizzes,
    )
