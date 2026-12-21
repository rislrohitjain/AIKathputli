import json
import time
from collections.abc import AsyncGenerator
from typing import Any

import httpx

from app.core.config import settings


class OllamaService:
    def __init__(self, base_url: str | None = None) -> None:
        self.base_url = (base_url or settings.ollama_base_url).rstrip("/")

    async def list_models(self) -> tuple[bool, list[dict[str, Any]]]:
        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                resp = await client.get(f"{self.base_url}/api/tags")
                resp.raise_for_status()
                data = resp.json()
                models = []
                for item in data.get("models", []):
                    details = item.get("details") or {}
                    models.append(
                        {
                            "name": item.get("name", ""),
                            "size": item.get("size"),
                            "modified_at": item.get("modified_at"),
                            "digest": item.get("digest"),
                            "parameter_size": details.get("parameter_size"),
                            "family": details.get("family"),
                        }
                    )
                return True, models
        except Exception:
            return False, []

    async def resolve_model_name(self, requested_model: str) -> str:
        """Return requested_model if available, else match prefix (e.g. llama3.2 -> llama3.2:1b)."""
        connected, models = await self.list_models()
        if not connected or not models:
            return requested_model

        names = [m["name"] for m in models if m.get("name")]
        if requested_model in names:
            return requested_model

        # Exact base match with :latest
        if f"{requested_model}:latest" in names:
            return f"{requested_model}:latest"

        # Prefix match e.g. llama3.2 -> llama3.2:1b, gemma2 -> gemma3:4b if no gemma2
        prefix_matches = [n for n in names if n.startswith(f"{requested_model}:")]
        if prefix_matches:
            return prefix_matches[0]

        family_prefix = requested_model.split(":", 1)[0].rstrip("0123456789.")
        if family_prefix:
            family_matches = [n for n in names if n.startswith(family_prefix)]
            if family_matches:
                return family_matches[0]

        # Last resort: first non-cloud, non-embedding chat model
        for n in names:
            if "embed" not in n and "cloud" not in n:
                return n
        return names[0]

    async def stream_pull_model(self, model_name: str) -> AsyncGenerator[str, None]:
        """Yield SSE-formatted JSON progress lines from Ollama /api/pull."""
        payload = {"model": model_name, "stream": True}
        try:
            async with httpx.AsyncClient(timeout=None) as client:
                async with client.stream(
                    "POST", f"{self.base_url}/api/pull", json=payload
                ) as response:
                    response.raise_for_status()
                    async for line in response.aiter_lines():
                        if not line:
                            continue
                        try:
                            chunk = json.loads(line)
                        except json.JSONDecodeError:
                            continue
                        total = chunk.get("total") or 0
                        completed = chunk.get("completed") or 0
                        percent = round((completed / total) * 100, 1) if total > 0 else None
                        event = {
                            "status": chunk.get("status", "pulling"),
                            "digest": chunk.get("digest"),
                            "total": total,
                            "completed": completed,
                            "percent": percent,
                            "done": chunk.get("status") == "success",
                        }
                        yield f"data: {json.dumps(event)}\n\n"
        except Exception as exc:
            yield f"data: {json.dumps({'status': 'error', 'error': str(exc), 'done': True})}\n\n"

    async def stream_chat(
        self,
        model: str,
        system_prompt: str,
        user_prompt: str,
        temperature: float,
        history: list[dict[str, str]] | None = None,
    ) -> AsyncGenerator[dict[str, Any], None]:
        """Stream tokens from Ollama /api/chat and emit final timing summary."""
        resolved_model = await self.resolve_model_name(model)
        started = time.perf_counter()
        messages: list[dict[str, str]] = [{"role": "system", "content": system_prompt}]
        if history:
            messages.extend(history[-4:])
        messages.append({"role": "user", "content": user_prompt})
        payload = {
            "model": resolved_model,
            "stream": True,
            "options": {"temperature": float(temperature)},
            "messages": messages,
        }
        full_text_parts: list[str] = []

        async with httpx.AsyncClient(timeout=httpx.Timeout(120.0, connect=5.0)) as client:
            async with client.stream("POST", f"{self.base_url}/api/chat", json=payload) as resp:
                resp.raise_for_status()
                async for line in resp.aiter_lines():
                    if not line:
                        continue
                    try:
                        chunk = json.loads(line)
                    except json.JSONDecodeError:
                        continue
                    message = chunk.get("message") or {}
                    token = message.get("content") or ""
                    if token:
                        full_text_parts.append(token)
                        yield {
                            "type": "token",
                            "token": token,
                            "model_used": resolved_model,
                        }
                    if chunk.get("done"):
                        latency_ms = max(1, int((time.perf_counter() - started) * 1000))
                        yield {
                            "type": "done",
                            "full_text": "".join(full_text_parts).strip(),
                            "model_used": resolved_model,
                            "latency_ms": latency_ms,
                        }
                        return

        latency_ms = max(1, int((time.perf_counter() - started) * 1000))
        yield {
            "type": "done",
            "full_text": "".join(full_text_parts).strip(),
            "model_used": resolved_model,
            "latency_ms": latency_ms,
        }


ollama_service = OllamaService()
