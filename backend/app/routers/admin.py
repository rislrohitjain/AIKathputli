from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import StreamingResponse
from sqlalchemy import desc, func, or_, select, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.database import get_db
from app.core.security import get_current_admin
from app.models.entities import AIConfig, AdminUser, CulturalQuiz, GestureLog, GuestSession
from app.schemas.schemas import (
    AIConfigOut,
    AIConfigUpdate,
    AdminOverviewOut,
    CulturalQuizCreate,
    CulturalQuizOut,
    CulturalQuizUpdate,
    GestureLogOut,
    LogsPaginatedOut,
    OllamaModelInfo,
    OllamaPullRequest,
)
from app.services.ollama_service import ollama_service

router = APIRouter(
    prefix="/api/admin",
    tags=["admin"],
    dependencies=[Depends(get_current_admin)],
)


@router.get("/overview", response_model=AdminOverviewOut)
async def get_admin_overview(
    db: AsyncSession = Depends(get_db),
    _: AdminUser = Depends(get_current_admin),
) -> AdminOverviewOut:
    postgres_connected = False
    try:
        await db.execute(text("SELECT 1"))
        postgres_connected = True
    except Exception:
        postgres_connected = False

    cfg = (await db.execute(select(AIConfig).order_by(AIConfig.id.asc()).limit(1))).scalar_one_or_none()
    avg_latency = await db.scalar(select(func.avg(GestureLog.latency_ms))) or 0.0
    total_sessions = await db.scalar(select(func.count(GuestSession.id))) or 0
    total_interactions = await db.scalar(select(func.count(GestureLog.id))) or 0
    active_quizzes = (
        await db.scalar(select(func.count(CulturalQuiz.id)).where(CulturalQuiz.is_active.is_(True)))
        or 0
    )

    ollama_connected, _ = await ollama_service.list_models()

    return AdminOverviewOut(
        display_name=cfg.display_name if cfg else settings.default_ai_display_name,
        active_model=cfg.active_model if cfg else settings.default_ollama_model,
        temperature=cfg.temperature if cfg else settings.default_temperature,
        avg_latency_ms=round(float(avg_latency), 1),
        total_guest_sessions=int(total_sessions),
        total_interactions=int(total_interactions),
        active_quizzes_count=int(active_quizzes),
        postgres_connected=postgres_connected,
        postgres_port=settings.effective_postgres_port,
        postgres_db=settings.postgres_db,
        ollama_connected=ollama_connected,
    )


@router.get("/ollama/models", response_model=list[OllamaModelInfo])
async def list_ollama_models() -> list[OllamaModelInfo]:
    connected, models = await ollama_service.list_models()
    if not connected:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Unable to reach local Ollama server at {settings.ollama_base_url}",
        )
    return [OllamaModelInfo(**m) for m in models]


@router.post("/ollama/pull")
async def pull_ollama_model(payload: OllamaPullRequest) -> StreamingResponse:
    return StreamingResponse(
        ollama_service.stream_pull_model(payload.model.strip()),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


@router.get("/config", response_model=AIConfigOut)
async def get_ai_config(db: AsyncSession = Depends(get_db)) -> AIConfigOut:
    cfg = (await db.execute(select(AIConfig).order_by(AIConfig.id.asc()).limit(1))).scalar_one_or_none()
    if cfg is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="AI config not initialized")
    return AIConfigOut.model_validate(cfg)


@router.put("/config", response_model=AIConfigOut)
async def update_ai_config(
    payload: AIConfigUpdate, db: AsyncSession = Depends(get_db)
) -> AIConfigOut:
    cfg = (await db.execute(select(AIConfig).order_by(AIConfig.id.asc()).limit(1))).scalar_one_or_none()
    if cfg is None:
        cfg = AIConfig(
            display_name=payload.display_name.strip(),
            active_model=payload.active_model.strip(),
            temperature=payload.temperature,
            system_prompt=payload.system_prompt.strip(),
        )
        db.add(cfg)
    else:
        cfg.display_name = payload.display_name.strip()
        cfg.active_model = payload.active_model.strip()
        cfg.temperature = payload.temperature
        cfg.system_prompt = payload.system_prompt.strip()

    await db.commit()
    await db.refresh(cfg)
    return AIConfigOut.model_validate(cfg)


@router.get("/quizzes", response_model=list[CulturalQuizOut])
async def list_quizzes(db: AsyncSession = Depends(get_db)) -> list[CulturalQuizOut]:
    result = await db.execute(select(CulturalQuiz).order_by(CulturalQuiz.id.asc()))
    return [CulturalQuizOut.model_validate(q) for q in result.scalars().all()]


@router.post("/quizzes", response_model=CulturalQuizOut, status_code=status.HTTP_201_CREATED)
async def create_quiz(
    payload: CulturalQuizCreate, db: AsyncSession = Depends(get_db)
) -> CulturalQuizOut:
    if payload.correct_option >= len(payload.options_json):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="correct_option index is out of bounds for options_json",
        )
    quiz = CulturalQuiz(**payload.model_dump())
    db.add(quiz)
    await db.commit()
    await db.refresh(quiz)
    return CulturalQuizOut.model_validate(quiz)


@router.put("/quizzes/{quiz_id}", response_model=CulturalQuizOut)
async def update_quiz(
    quiz_id: int, payload: CulturalQuizUpdate, db: AsyncSession = Depends(get_db)
) -> CulturalQuizOut:
    quiz = await db.get(CulturalQuiz, quiz_id)
    if quiz is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Quiz not found")

    update_data = payload.model_dump(exclude_unset=True)
    new_options = update_data.get("options_json", quiz.options_json)
    new_correct = update_data.get("correct_option", quiz.correct_option)
    if new_correct >= len(new_options):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="correct_option index is out of bounds for options_json",
        )

    for key, value in update_data.items():
        setattr(quiz, key, value)

    await db.commit()
    await db.refresh(quiz)
    return CulturalQuizOut.model_validate(quiz)


@router.delete("/quizzes/{quiz_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_quiz(quiz_id: int, db: AsyncSession = Depends(get_db)) -> None:
    quiz = await db.get(CulturalQuiz, quiz_id)
    if quiz is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Quiz not found")
    await db.delete(quiz)
    await db.commit()


@router.get("/logs", response_model=LogsPaginatedOut)
async def list_logs(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    cue: str | None = Query(default=None),
    search: str | None = Query(default=None),
    db: AsyncSession = Depends(get_db),
) -> LogsPaginatedOut:
    base_stmt = (
        select(GestureLog, GuestSession.session_code)
        .join(GuestSession, GestureLog.session_id == GuestSession.id)
    )
    count_stmt = (
        select(func.count(GestureLog.id))
        .join(GuestSession, GestureLog.session_id == GuestSession.id)
    )

    filters = []
    if cue and cue.strip() and cue.strip().lower() != "all":
        filters.append(GestureLog.gesture_cue == cue.strip().lower())
    if search and search.strip():
        pattern = f"%{search.strip()}%"
        filters.append(
            or_(
                GuestSession.session_code.ilike(pattern),
                GestureLog.prompt_input.ilike(pattern),
                GestureLog.ai_response.ilike(pattern),
                GestureLog.model_used.ilike(pattern),
            )
        )

    for f in filters:
        base_stmt = base_stmt.where(f)
        count_stmt = count_stmt.where(f)

    total = int(await db.scalar(count_stmt) or 0)
    rows = (
        await db.execute(
            base_stmt.order_by(desc(GestureLog.created_at), desc(GestureLog.id))
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
    ).all()

    items = [
        GestureLogOut(
            id=log.id,
            session_id=log.session_id,
            session_code=session_code,
            gesture_cue=log.gesture_cue,
            model_used=log.model_used,
            latency_ms=log.latency_ms,
            prompt_input=log.prompt_input,
            ai_response=log.ai_response,
            created_at=log.created_at,
        )
        for log, session_code in rows
    ]

    return LogsPaginatedOut(items=items, total=total, page=page, page_size=page_size)
