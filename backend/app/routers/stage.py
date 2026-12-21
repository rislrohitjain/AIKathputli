from datetime import datetime, timezone
import logging

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.database import get_db
from app.models.entities import AIConfig, CulturalQuiz
from app.routers.ws_stage import ALLOWED_LANGUAGE_RULES, GESTURE_PROMPTS, _get_live_ai_config
from app.schemas.schemas import CulturalQuizOut, StageChatOut, StageChatRequest, StageConfigOut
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


@router.get("/ollama/models")
async def list_public_ollama_models():
    connected, models = await ollama_service.list_models()
    return models if connected else []


@router.post("/chat", response_model=StageChatOut)
async def stage_chat(payload: StageChatRequest) -> StageChatOut:
    cue = (payload.gesture_cue or "chat").strip().lower()
    user_text = (payload.text or "").strip()
    lang = payload.language.strip().lower()
    if lang not in ALLOWED_LANGUAGE_RULES:
        lang = "hindi"

    _, active_model, temperature, system_prompt = await _get_live_ai_config()
    chosen_model = (payload.model or "").strip() or active_model

    if user_text and cue != "chat":
        prompt_input = f"[Gesture: {cue}] {user_text}"
    elif user_text:
        prompt_input = user_text
    else:
        prompt_input = GESTURE_PROMPTS.get(
            cue, "अतिथि की बात का 1-2 छोटे सजीव वाक्यों में सीधा उत्तर दें।"
        )

    anti_repeat = (
        "Context: The show is already underway; do NOT welcome the guest again."
        if payload.history
        else ""
    )
    effective_prompt = f"{system_prompt}\n\n{ALLOWED_LANGUAGE_RULES[lang]}\n{anti_repeat}".strip()

    try:
        final_text = ""
        final_model = chosen_model
        final_latency = 0
        async for event in ollama_service.stream_chat(
            model=chosen_model,
            system_prompt=effective_prompt,
            user_prompt=prompt_input,
            temperature=temperature,
            history=payload.history,
        ):
            if event["type"] == "done":
                final_text = event["full_text"]
                final_model = event["model_used"]
                final_latency = event["latency_ms"]
        return StageChatOut(
            ollama_connected=True,
            model_used=final_model,
            latency_ms=final_latency,
            response=final_text,
        )
    except Exception as exc:
        return StageChatOut(
            ollama_connected=False,
            model_used=chosen_model,
            latency_ms=0,
            response="",
            reason=str(exc),
        )
