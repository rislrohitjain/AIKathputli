import asyncio
import json
import logging
import random
import time
from datetime import datetime, timezone

from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from sqlalchemy import select

from app.core.config import settings
from app.core.database import AsyncSessionLocal
from app.models.entities import AIConfig, GestureLog, GuestSession
from app.services.kinematics_service import kinematics_service
from app.services.ollama_service import ollama_service
from app.services.seed import DEFAULT_HARDIK_PROMPT

logger = logging.getLogger("aikatputli.ws")
router = APIRouter(tags=["websocket"])

GESTURE_PROMPTS: dict[str, str] = {
    "namaste": (
        "अतिथि ने नमस्ते का इशारा किया है। हार्दिक के रूप में 1 छोटे वाक्य में सादर प्रणाम कहें।"
    ),
    "wave": (
        "अतिथि ने मंच की ओर हाथ हिलाया (Wave) है। बिना किसी स्वागत भाषण या 'क्या पूछना है' के, 1 छोटे मज़ेदार वाक्य में कठपुतली अंदाज़ में प्रतिक्रिया दें।"
    ),
    "spin": (
        "कठपुतलियां अभी तेज़ शाही चक्कर (Spin) लगा रही हैं। बिना स्वागत किए सीधे 1-2 छोटे वाक्यों में लहरिया पगड़ी और बांधनी घाघरे की घूम पर टिप्पणी करें।"
    ),
    "folk-dance": (
        "मंच पर अभी राजस्थानी लोक नृत्य (Folk Dance) चल रहा है। बिना स्वागत दोहराए सीधे 1-2 छोटे ऊर्जावान वाक्यों में ढोलक और घूमर की ताल का वर्णन करें।"
    ),
}

ALLOWED_LANGUAGE_RULES: dict[str, str] = {
    "hindi": (
        "LANGUAGE RULE: Reply strictly in natural spoken Devanagari Hindi (हिन्दी). "
        "Do NOT repeat welcome speeches ('स्वागत है', 'खम्मा घणी', 'पधारो म्हारे देस', 'कुछ पूछें') again and again. "
        "Answer directly in 1-2 crisp sentences (plain text only, no markdown, no asterisks, no emojis)."
    ),
    "rajasthani": (
        "LANGUAGE RULE: Reply strictly in natural Rajasthani (राजस्थानी in Devanagari script). "
        "Do NOT repeat welcome speeches ('पधारो म्हारे देस', 'स्वागत है') again and again. "
        "Answer directly in 1-2 crisp sentences (plain text only, no markdown, no asterisks, no emojis)."
    ),
    "english": (
        "LANGUAGE RULE: Reply strictly in natural Indian English. "
        "Do NOT repeat welcome speeches or 'ask me anything' again and again. "
        "Answer directly in 1-2 crisp sentences (plain text only, no markdown, no asterisks, no emojis)."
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

    rig_state = {"state": "idle", "started_at": time.monotonic(), "token_pulse": 0.0}
    rig_task: asyncio.Task[None] | None = None
    chat_history: list[dict[str, str]] = []

    async def _send_rig_burst(duration_s: float = 3.5) -> None:
        deadline = time.monotonic() + duration_s
        try:
            while time.monotonic() < deadline:
                elapsed = time.monotonic() - rig_state["started_at"]
                frame = kinematics_service.build_rig_frame(
                    state=rig_state["state"],
                    elapsed_s=elapsed,
                    token_pulse=rig_state["token_pulse"],
                )
                await websocket.send_json(frame)
                rig_state["token_pulse"] = max(0.0, rig_state["token_pulse"] - 0.18)
                await asyncio.sleep(0.05)  # 20 Hz skeletal coordinate stream
        except asyncio.CancelledError:
            return
        except Exception:
            return

    async def _trigger_state(next_state: str, burst_s: float = 4.0) -> None:
        nonlocal rig_task
        rig_state["state"] = next_state
        rig_state["started_at"] = time.monotonic()
        if rig_task and not rig_task.done():
            rig_task.cancel()
        await websocket.send_json(
            {
                "type": "pose_state_trigger",
                "state_trigger": next_state,
                "rig": kinematics_service.build_rig_frame(next_state, 0.0, rig_state["token_pulse"]),
            }
        )
        rig_task = asyncio.create_task(_send_rig_burst(burst_s))

    # Stream initial idle skeletal coordinate pose on connect
    await _trigger_state("idle", burst_s=0.6)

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

            if msg_type == "state_trigger":
                next_state = (data.get("state") or "idle").strip().lower()
                burst = float(data.get("duration_s") or 4.0)
                await _trigger_state(next_state, burst_s=min(12.0, max(0.5, burst)))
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
                    "अतिथि की बात का 1-2 छोटे सजीव वाक्यों में सीधा उत्तर दें।",
                )

            display_name, active_model, temperature, system_prompt = await _get_live_ai_config()
            anti_repeat_note = (
                "Context: The show is already underway; do NOT welcome the guest again."
                if chat_history
                else ""
            )
            effective_system_prompt = (
                f"{system_prompt}\n\n{ALLOWED_LANGUAGE_RULES[requested_lang]}\n{anti_repeat_note}".strip()
            )

            initial_pose_state = cue if cue in ("namaste", "wave", "spin", "folk-dance") else "thinking"
            await _trigger_state(initial_pose_state, burst_s=10.0)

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
                switched_to_speaking = False

                async for event in ollama_service.stream_chat(
                    model=active_model,
                    system_prompt=effective_system_prompt,
                    user_prompt=prompt_input,
                    temperature=temperature,
                    history=chat_history,
                ):
                    if event["type"] == "token":
                        rig_state["token_pulse"] = 1.0
                        if not switched_to_speaking and cue == "chat":
                            switched_to_speaking = True
                            await _trigger_state("speaking", burst_s=8.0)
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
                    final_text = "देखिए, कठपुतलियां ताल पर थिरक रही हैं!"

                chat_history.append({"role": "user", "content": prompt_input})
                chat_history.append({"role": "assistant", "content": final_text})
                if len(chat_history) > 4:
                    del chat_history[:-4]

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
                        "pose_state": cue if cue in ("namaste", "wave", "spin", "folk-dance") else "speaking",
                    }
                )
            except Exception as exc:
                await _trigger_state("idle", burst_s=0.5)
                await websocket.send_json(
                    {
                        "type": "error",
                        "gesture_cue": cue,
                        "message": f"Ollama inference error: {exc}",
                    }
                )
    except WebSocketDisconnect:
        if rig_task and not rig_task.done():
            rig_task.cancel()
        return
