"""Ways to get a raw extraction. Each takes the message and returns a dict, or raises ExtractionError."""

from __future__ import annotations

import http.client
import json
import os
import urllib.request
from collections.abc import Callable
from pathlib import Path
from typing import TYPE_CHECKING

from .schema import ModelExtraction

if TYPE_CHECKING:
    import anthropic

Backend = Callable[[str], dict]

SYSTEM_PROMPT = Path(__file__).with_name("prompt.md").read_text(encoding="utf-8")
DEFAULT_CLAUDE_MODEL = "claude-opus-5-5"


class ExtractionError(Exception):
    """The model gave nothing usable. The message is a short code, safe to log."""


def user_turn(message: str) -> str:
    # JSON encoding means the customer cannot close a delimiter and write outside it.
    return json.dumps({"customer_message": message}, ensure_ascii=False)


def claude_backend(
    model: str | None = None,
    client: anthropic.Anthropic | None = None,
    on_response: Callable[[object], None] | None = None,
) -> Backend:
    """on_response sees every raw reply, for logging token use."""
    import anthropic  # slow to load, and the local model does not need it

    model = model or os.environ.get("DISPUTE_MODEL", DEFAULT_CLAUDE_MODEL)
    client = client or anthropic.Anthropic(timeout=60.0)
    schema = anthropic.transform_schema(ModelExtraction)

    def extract(message: str) -> dict:
        try:
            response = client.beta.messages.create(
                model=model,
                max_tokens=4000,
                system=[{"type": "text", "text": SYSTEM_PROMPT, "cache_control": {"type": "ephemeral"}}],
                messages=[{"role": "user", "content": user_turn(message)}],
                output_config={"effort": "low", "format": {"type": "json_schema", "schema": schema}},
                betas=["server-side-fallback-2026-07-01"],
                fallbacks="default",
            )
        except anthropic.RateLimitError as e:
            raise ExtractionError("MODEL_RATE_LIMITED") from e
        except anthropic.APIStatusError as e:
            if e.status_code < 500:
                raise  # a bad key or request is our bug, so do not hide it as a case outcome
            raise ExtractionError("MODEL_UNAVAILABLE") from e
        except anthropic.APIConnectionError as e:
            raise ExtractionError("MODEL_UNAVAILABLE") from e
        if on_response:
            on_response(response)
        if response.stop_reason != "end_turn":
            raise ExtractionError(f"MODEL_STOPPED_{str(response.stop_reason).upper()}")
        return _loads("".join(b.text for b in response.content if b.type == "text"))

    return extract


def ollama_backend(model: str = "qwen3:4b-instruct", url: str = "http://localhost:11434") -> Backend:
    """Free local model, for development and for checking the guards against a weaker model."""

    def extract(message: str) -> dict:
        body = {
            "model": model,
            "stream": False,
            "format": ModelExtraction.model_json_schema(),
            "options": {"temperature": 0, "seed": 0, "num_ctx": 4096, "num_predict": 600},
            "messages": [
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": user_turn(message)},
            ],
        }
        request = urllib.request.Request(
            f"{url}/api/chat", json.dumps(body).encode(), {"Content-Type": "application/json"}
        )
        try:
            with urllib.request.urlopen(request, timeout=300) as r:
                reply = _loads(r.read())
        except (OSError, http.client.HTTPException) as e:  # OSError covers URLError, timeouts and dropped connections
            raise ExtractionError("MODEL_UNAVAILABLE") from e
        try:
            return _loads(reply["message"]["content"])
        except (KeyError, TypeError) as e:
            raise ExtractionError("MODEL_INVALID_OUTPUT") from e

    return extract


def _loads(text: str | bytes) -> dict:
    try:
        value = json.loads(text)
    except ValueError as e:
        raise ExtractionError("MODEL_INVALID_OUTPUT") from e
    if not isinstance(value, dict):
        raise ExtractionError("MODEL_INVALID_OUTPUT")
    return value
