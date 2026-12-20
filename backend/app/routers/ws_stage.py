import json
import logging
import random
from datetime import datetime, timezone

from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from sqlalchemy import select

from app.core.config import settings
from app.core.database import AsyncSessionLocal
from app.models.entities import AIConfig, GestureLog, GuestSession
from app.services.ollama_service import ollama_service
from app.services.seed import DEFAULT_HARDIK_PROMPT

logger = logging.getLogger("aikatputli.ws")
router = APIRouter(tags=["websocket"])

GESTURE_PROMPTS: dict[str, str] = {
    "namaste": (
        "अतिथि ने अभी दोनों हाथ जोड़कर नमस्ते और प्रणाम किया है। "
        "हार्दिक के रूप में शुद्ध और आत्मीय देवनागरी हिन्दी में 'खम्मा घणी' और 'जय जिनेंद्र' कहकर "
        "लहरिया सूत्रधार व बांधनी नृत्यांगना की ओर से उनका हार्दिक स्वागत करें।"
    ),
    "wave": (
        "अतिथि ने मंच की ओर हाथ हिलाकर अभिवादन (Wave) किया है। "
        "मधुर देवनागरी हिन्दी में मुस्कुराते हुए उत्तर दें और उन्हें जयपुर की किसी धरोहर या नृत्य का आनंद लेने को कहें।"
    ),
    "spin": (
        "अतिथि के इशारे पर कठपुतलियां शाही चक्कर (Spin) लगा रही हैं। "
        "देवनागरी हिन्दी में लहरिया पगड़ी और बांधनी घाघरे की सुंदर घूम का वर्णन 2 छोटे वाक्यों में करें।"
    ),
    "folk-dance": (
        "अतिथि ने राजस्थानी लोक नृत्य (Folk Dance) शुरू किया है। "
        "ढोलक और सारंगी की थाप पर बांधनी नृत्यांगना के घूमर नृत्य का वर्णन आत्मीय देवनागरी हिन्दी में करें।"
    ),
}

ALLOWED_LANGUAGE_RULES: dict[str, str] = {
    "hindi": (
        "LANGUAGE RULE: Reply strictly in natural spoken Devanagari Hindi (हिन्दी) with warm Rajasthani "
        "greetings like खम्मा घणी. Do NOT use any language other than Hindi, Rajasthani, or English. "
        "Write plain spoken text only (no markdown, no asterisks, no emojis)."
    ),
    "rajasthani": (
        "LANGUAGE RULE: Reply strictly in warm Rajasthani (राजस्थानी / मारवाड़ी-ढूंढाड़ी in Devanagari script). "
        "Do NOT use any language other than Hindi, Rajasthani, or English. "
        "Write plain spoken text only (no markdown, no asterisks, no emojis)."
    ),
    "english": (
        "LANGUAGE RULE: Reply strictly in warm Indian English with occasional Jaipur heritage greetings "
        "like Khamma Ghani. Do NOT use any language other than Hindi, Rajasthani, or English. "
        "Write plain spoken text only (no markdown, no asterisks, no emojis)."
    ),
}


async def _get_or_create_session(session_code: str | None) -> tuple[int | None, str]:
    code = (session_code or "").strip()
    if not code:
        code = f"#GS-{random.randint(1000, 9999)}"
    elif not code.startswith("#"):
        code = f"#{code}"

    try:
        async with AsyncSessionLocal() as db:
            existing = (
                await db.execute(select(GuestSession).where(GuestSession.session_code == code))
            ).scalar_one_or_none()
            if existing is not None:
                existing.last_active_at = datetime.now(timezone.utc)
                await db.commit()
                return existing.id, existing.session_code

            guest_session = GuestSession(session_code=code)
            db.add(guest_session)
            await db.commit()
            await db.refresh(guest_session)
            return guest_session.id, guest_session.session_code
    except Exception as exc:
        logger.warning("Session DB fallback for %s: %s", code, exc)
        return None, code


async def _get_live_ai_config() -> tuple[str, str, float, str]:
    try:
        async with AsyncSessionLocal() as db:
            cfg = (
                await db.execute(select(AIConfig).order_by(AIConfig.id.asc()).limit(1))
            ).scalar_one_or_none()
            if cfg is not None:
                return cfg.display_name, cfg.active_model, cfg.temperature, cfg.system_prompt
    except Exception as exc:
        logger.warning("AI config DB fallback: %s", exc)

    return (
        settings.default_ai_display_name,
        settings.default_ollama_model,
        settings.default_temperature,
        DEFAULT_HARDIK_PROMPT,
    )


async def _save_gesture_log(
    session_id: int | None,
    gesture_cue: str,
    model_used: str,
    latency_ms: int,
    prompt_input: str,
    ai_response: str,
) -> None:
    if session_id is None:
        return
    try:
        async with AsyncSessionLocal() as db:
            guest_session = await db.get(GuestSession, session_id)
            if guest_session is not None:
                guest_session.last_active_at = datetime.now(timezone.utc)
            db.add(
                GestureLog(
                    session_id=session_id,
                    gesture_cue=gesture_cue,
                    model_used=model_used,
                    latency_ms=latency_ms,
                    prompt_input=prompt_input,
                    ai_response=ai_response,
                )
            )
            await db.commit()
    except Exception as exc:
        logger.warning("Skipping gesture log save (DB unavailable: %s)", exc)


@router.websocket("/ws/stage")
async def stage_websocket(websocket: WebSocket) -> None:
    await websocket.accept()
    requested_code = websocket.query_params.get("session_code")
    session_id, session_code = await _get_or_create_session(requested_code)

    display_name, active_model, _, _ = await _get_live_ai_config()
    await websocket.send_json(
        {
            "type": "session_ready",
            "session_code": session_code,
            "display_name": display_name,
            "active_model": active_model,
        }
    )

    try:
        while True:
            raw_text = await websocket.receive_text()
            try:
                data = json.loads(raw_text)
            except json.JSONDecodeError:
                data = {"type": "chat", "text": raw_text}

            msg_type = (data.get("type") or "chat").lower()
            cue = (data.get("gesture_cue") or data.get("cue") or "").strip().lower()
            user_text = (data.get("text") or "").strip()
            requested_lang = (data.get("language") or "hindi").strip().lower()
            if requested_lang not in ALLOWED_LANGUAGE_RULES:
                requested_lang = "hindi"

            if msg_type == "ping":
                await websocket.send_json({"type": "pong"})
                continue

            if not cue:
                cue = "chat"

            if user_text and cue != "chat":
                prompt_input = f"[Gesture: {cue}] {user_text}"
            elif user_text:
                prompt_input = user_text
            else:
                prompt_input = GESTURE_PROMPTS.get(
                    cue,
                    "अतिथि का हार्दिक स्वागत देवनागरी हिन्दी में 2 मधुर वाक्यों में करें।",
                )

            display_name, active_model, temperature, system_prompt = await _get_live_ai_config()
            effective_system_prompt = f"{system_prompt}\n\n{ALLOWED_LANGUAGE_RULES[requested_lang]}"

            await websocket.send_json(
                {
                    "type": "inference_start",
                    "session_code": session_code,
                    "gesture_cue": cue,
                    "display_name": display_name,
                    "requested_model": active_model,
                }
            )

            try:
                final_text = ""
                final_model = active_model
                final_latency = 0

                async for event in ollama_service.stream_chat(
                    model=active_model,
                    system_prompt=effective_system_prompt,
                    user_prompt=prompt_input,
                    temperature=temperature,
                ):
                    if event["type"] == "token":
                        await websocket.send_json(
                            {
                                "type": "token",
                                "token": event["token"],
                                "gesture_cue": cue,
                                "model_used": event["model_used"],
                            }
                        )
                    elif event["type"] == "done":
                        final_text = event["full_text"]
                        final_model = event["model_used"]
                        final_latency = event["latency_ms"]

                if not final_text:
                    final_text = (
                        "खम्मा घणी! जयपुर के इस रंगमंच पर आपका हार्दिक स्वागत है। "
                        "कृपया हाथ का इशारा करें या अपना प्रश्न पूछें!"
                    )

                await _save_gesture_log(
                    session_id=session_id,
                    gesture_cue=cue,
                    model_used=final_model,
                    latency_ms=final_latency,
                    prompt_input=prompt_input,
                    ai_response=final_text,
                )

                await websocket.send_json(
                    {
                        "type": "inference_complete",
                        "session_code": session_code,
                        "display_name": display_name,
                        "gesture_cue": cue,
                        "model_used": final_model,
                        "latency_ms": final_latency,
                        "response": final_text,
                    }
                )
            except Exception as exc:
                await websocket.send_json(
                    {
                        "type": "error",
                        "gesture_cue": cue,
                        "message": f"Ollama inference error: {exc}",
                    }
                )
    except WebSocketDisconnect:
        return
