"""Async LLM service with singleton clients (Groq when GROQ_API_KEY is set, Gemini supported)."""

import json
import re
from typing import Any

from google import genai
from google.genai import types
from google.genai.errors import APIError
from groq import APIError as GroqAPIError, AsyncGroq

from app.config import get_settings
from app.prompts import FEEDBACK_SYSTEM_PROMPT, MARGARET_SYSTEM_PROMPT
from app.schemas import (
    CategoryScore,
    ChatRequest,
    ChatResponse,
    FeedbackRequest,
    FeedbackResponse,
    HistoryMessage,
)

# Cap recent conversation history sent per turn so input tokens & TTFT stay flat.
MAX_HISTORY_TURNS = 12

# Strict JSON schemas for Groq structured outputs (prevents json_validate_failed errors).
_CHAT_JSON_SCHEMA: dict[str, Any] = {
    "type": "object",
    "properties": {
        "mode": {"type": "string", "enum": ["in_character", "safety_breakout"]},
        "reply": {"type": "string"},
        "trust_level": {"type": "integer"},
        "tone_detected": {
            "type": "string",
            "enum": ["patient", "neutral", "rushed", "distressed"],
        },
        "emotional_state": {"type": "string"},
    },
    "required": ["mode", "reply", "trust_level", "tone_detected", "emotional_state"],
    "additionalProperties": False,
}

_FEEDBACK_CATEGORY_SCHEMA: dict[str, Any] = {
    "type": "object",
    "properties": {
        "score": {"type": "integer"},
        "summary": {"type": "string"},
    },
    "required": ["score", "summary"],
    "additionalProperties": False,
}

_FEEDBACK_JSON_SCHEMA: dict[str, Any] = {
    "type": "object",
    "properties": {
        "communication": _FEEDBACK_CATEGORY_SCHEMA,
        "consent": _FEEDBACK_CATEGORY_SCHEMA,
        "dignity": _FEEDBACK_CATEGORY_SCHEMA,
        "strength": {"type": "string"},
        "next_step": {"type": "string"},
    },
    "required": ["communication", "consent", "dignity", "strength", "next_step"],
    "additionalProperties": False,
}

# Module-level singleton clients reused across all requests.
_gemini_client: genai.Client | None = None
_gemini_client_key: str = ""
_groq_client: AsyncGroq | None = None
_groq_client_key: str = ""

_CHAT_THINKING_CONFIG = types.ThinkingConfig(thinking_budget=0)


class GeminiConfigError(RuntimeError):
    """Raised when the active LLM API key is missing or still set to placeholder."""


class GeminiServiceError(RuntimeError):
    """Raised when the LLM API call fails or returns unusable output."""


def _get_gemini_client(api_key: str) -> genai.Client:
    global _gemini_client, _gemini_client_key
    if _gemini_client is None or _gemini_client_key != api_key:
        _gemini_client = genai.Client(api_key=api_key)
        _gemini_client_key = api_key
    return _gemini_client


def _get_groq_client(api_key: str) -> AsyncGroq:
    global _groq_client, _groq_client_key
    if _groq_client is None or _groq_client_key != api_key:
        _groq_client = AsyncGroq(api_key=api_key)
        _groq_client_key = api_key
    return _groq_client


def init_clients() -> None:
    """Eagerly initialize the active LLM client at startup if configured."""
    settings = get_settings()
    if settings.is_groq_configured:
        _get_groq_client(settings.groq_api_key)
    if settings.is_gemini_configured:
        _get_gemini_client(settings.gemini_api_key)


def _strip_json_fences(raw_text: str) -> str:
    cleaned = raw_text.strip()
    match = re.match(r"^```(?:json)?\s*(.*?)\s*```$", cleaned, flags=re.DOTALL | re.IGNORECASE)
    return match.group(1).strip() if match else cleaned


def _parse_json_text(raw_text: str, provider: str) -> dict[str, Any]:
    if not raw_text or not raw_text.strip():
        raise GeminiServiceError(f"{provider} returned an empty response.")
    try:
        return json.loads(_strip_json_fences(raw_text))
    except json.JSONDecodeError as exc:
        raise GeminiServiceError(f"{provider} returned invalid JSON.") from exc


def _clamp_int(value: Any, minimum: int = 0, maximum: int = 100, default: int = 50) -> int:
    try:
        numeric = int(round(float(value)))
    except (TypeError, ValueError):
        return default
    return max(minimum, min(maximum, numeric))


def _normalize_chat_dict(data: dict[str, Any], current_trust: int) -> ChatResponse:
    mode = "safety_breakout" if data.get("mode") == "safety_breakout" else "in_character"
    tone = data.get("tone_detected", "neutral")
    if tone not in {"patient", "neutral", "rushed", "distressed"}:
        tone = "distressed" if mode == "safety_breakout" else "neutral"
    if mode == "safety_breakout":
        tone = "distressed"

    trust = current_trust if mode == "safety_breakout" else _clamp_int(
        data.get("trust_level"), default=current_trust
    )
    emotional_state = (
        "Roleplay Paused"
        if mode == "safety_breakout"
        else str(data.get("emotional_state", "Hesitant")).strip()[:48] or "Hesitant"
    )
    reply = str(data.get("reply", "")).strip()
    if not reply:
        raise GeminiServiceError("Model returned an empty reply.")

    return ChatResponse(
        mode=mode,
        reply=reply,
        trust_level=trust,
        tone_detected=tone,
        emotional_state=emotional_state,
    )


def _normalize_feedback_dict(data: dict[str, Any]) -> FeedbackResponse:
    def _build_category(key: str) -> CategoryScore:
        raw = data.get(key) or {}
        if not isinstance(raw, dict):
            raw = {}
        return CategoryScore(
            score=_clamp_int(raw.get("score"), default=50),
            summary=str(raw.get("summary", "No summary provided.")).strip() or "No summary provided.",
        )

    return FeedbackResponse(
        communication=_build_category("communication"),
        consent=_build_category("consent"),
        dignity=_build_category("dignity"),
        strength=str(data.get("strength", "You engaged with a challenging aged-care scenario.")).strip(),
        next_step=str(
            data.get("next_step", "Open warmly, validate Margaret's comfort, and offer one small choice.")
        ).strip(),
    )


def _build_chat_user_prompt(
    history: list[HistoryMessage],
    latest_message: str,
    trust_level: int,
) -> str:
    """Format recent history inside a single user turn so the model never mimics plain-text assistant turns."""
    recent_history = history[-MAX_HISTORY_TURNS:] if len(history) > MAX_HISTORY_TURNS else history
    latest_clean = latest_message.strip()

    # Avoid duplicating the latest message if the caller already appended it to history.
    if (
        recent_history
        and recent_history[-1].role == "user"
        and recent_history[-1].content.strip() == latest_clean
    ):
        recent_history = recent_history[:-1]

    lines: list[str] = []
    if recent_history:
        lines.append("Recent conversation:")
        for msg in recent_history:
            text = msg.content.strip()
            if not text:
                continue
            speaker = "Student" if msg.role == "user" else "Margaret"
            lines.append(f"{speaker}: {text}")
        lines.append("")

    lines.append(f"[Current trust_level: {trust_level}/100]")
    lines.append(f"Latest student message: {latest_clean}")
    lines.append("Respond with the required JSON object only.")
    return "\n".join(lines)


def _format_transcript(history: list[HistoryMessage]) -> str:
    if not history:
        return "(No dialogue turns were recorded.)"
    lines: list[str] = []
    for index, msg in enumerate(history, start=1):
        speaker = "Student" if msg.role == "user" else "Margaret / Facilitator"
        lines.append(f"{index}. {speaker}: {msg.content.strip()}")
    return "\n".join(lines)


async def _call_groq_json(
    *,
    api_key: str,
    model_name: str,
    messages: list[dict[str, str]],
    schema_name: str,
    schema: dict[str, Any],
    temperature: float,
    max_tokens: int,
    reasoning_effort: str | None = None,
) -> dict[str, Any]:
    client = _get_groq_client(api_key)
    kwargs: dict[str, Any] = {
        "model": model_name,
        "messages": messages,
        "response_format": {
            "type": "json_schema",
            "json_schema": {
                "name": schema_name,
                "strict": True,
                "schema": schema,
            },
        },
        "temperature": temperature,
        "max_tokens": max_tokens,
    }
    if reasoning_effort:
        kwargs["reasoning_effort"] = reasoning_effort

    last_error: Exception | None = None
    for attempt in range(2):
        try:
            response = await client.chat.completions.create(**kwargs)
            content = response.choices[0].message.content or ""
            return _parse_json_text(content, "Groq")
        except GroqAPIError as exc:
            last_error = exc
            err_text = str(exc)
            # Retry once on transient JSON validation or server hiccup.
            if attempt == 0 and ("json_validate_failed" in err_text or "503" in err_text):
                continue
            raise GeminiServiceError(f"Groq API error: {exc.message or exc}") from exc
        except GeminiServiceError as exc:
            last_error = exc
            if attempt == 0:
                continue
            raise
        except Exception as exc:
            raise GeminiServiceError(f"Failed to contact Groq service: {exc}") from exc

    raise GeminiServiceError(f"Groq API error: {last_error}")


async def generate_chat_reply(payload: ChatRequest) -> ChatResponse:
    """Send capped recent history and latest student utterance asynchronously."""
    settings = get_settings()
    if not settings.is_api_key_configured:
        raise GeminiConfigError(
            "No LLM API key is configured. Add GROQ_API_KEY or GEMINI_API_KEY to "
            "backend/.env and restart the backend server."
        )

    user_prompt = _build_chat_user_prompt(payload.history, payload.message, payload.trust_level)

    if settings.active_provider == "groq":
        data = await _call_groq_json(
            api_key=settings.groq_api_key,
            model_name=settings.groq_model,
            messages=[
                {"role": "system", "content": MARGARET_SYSTEM_PROMPT},
                {"role": "user", "content": user_prompt},
            ],
            schema_name="chat_response",
            schema=_CHAT_JSON_SCHEMA,
            temperature=0.6,
            max_tokens=320,
            reasoning_effort="low",
        )
        return _normalize_chat_dict(data, payload.trust_level)

    # Async Gemini path with singleton client, capped output tokens, and thinking disabled.
    client = _get_gemini_client(settings.gemini_api_key)
    try:
        response = await client.aio.models.generate_content(
            model=settings.gemini_model,
            contents=user_prompt,
            config=types.GenerateContentConfig(
                system_instruction=MARGARET_SYSTEM_PROMPT,
                response_mime_type="application/json",
                response_schema=ChatResponse,
                thinking_config=_CHAT_THINKING_CONFIG,
                temperature=0.6,
                max_output_tokens=150,
            ),
        )
    except APIError as exc:
        raise GeminiServiceError(f"Gemini API error: {exc.message or exc}") from exc
    except Exception as exc:
        raise GeminiServiceError(f"Failed to contact Gemini service: {exc}") from exc

    parsed = getattr(response, "parsed", None)
    if isinstance(parsed, ChatResponse):
        return _normalize_chat_dict(parsed.model_dump(), payload.trust_level)
    return _normalize_chat_dict(
        _parse_json_text(getattr(response, "text", ""), "Gemini"),
        payload.trust_level,
    )


async def generate_session_feedback(payload: FeedbackRequest) -> FeedbackResponse:
    """Evaluate the full session transcript asynchronously."""
    settings = get_settings()
    if not settings.is_api_key_configured:
        raise GeminiConfigError(
            "No LLM API key is configured. Add GROQ_API_KEY or GEMINI_API_KEY to "
            "backend/.env and restart the backend server."
        )

    transcript = _format_transcript(payload.history)
    user_prompt = (
        f"final_trust_level: {payload.final_trust_level}/100\n"
        f"safety_triggered: {str(payload.safety_triggered).lower()}\n\n"
        f"Transcript:\n{transcript}\n\n"
        f"Respond with the required JSON object only."
    )

    if settings.active_provider == "groq":
        data = await _call_groq_json(
            api_key=settings.groq_api_key,
            model_name=settings.groq_model,
            messages=[
                {"role": "system", "content": FEEDBACK_SYSTEM_PROMPT},
                {"role": "user", "content": user_prompt},
            ],
            schema_name="feedback_response",
            schema=_FEEDBACK_JSON_SCHEMA,
            temperature=0.3,
            max_tokens=900,
            reasoning_effort="low",
        )
        return _normalize_feedback_dict(data)

    client = _get_gemini_client(settings.gemini_api_key)
    try:
        response = await client.aio.models.generate_content(
            model=settings.gemini_model,
            contents=user_prompt,
            config=types.GenerateContentConfig(
                system_instruction=FEEDBACK_SYSTEM_PROMPT,
                response_mime_type="application/json",
                response_schema=FeedbackResponse,
                thinking_config=_CHAT_THINKING_CONFIG,
                temperature=0.3,
                max_output_tokens=450,
            ),
        )
    except APIError as exc:
        raise GeminiServiceError(f"Gemini API error: {exc.message or exc}") from exc
    except Exception as exc:
        raise GeminiServiceError(f"Failed to contact Gemini service: {exc}") from exc

    parsed = getattr(response, "parsed", None)
    if isinstance(parsed, FeedbackResponse):
        return _normalize_feedback_dict(parsed.model_dump())
    return _normalize_feedback_dict(_parse_json_text(getattr(response, "text", ""), "Gemini"))
