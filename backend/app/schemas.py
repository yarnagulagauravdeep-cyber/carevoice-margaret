"""Pydantic request and response schemas for CareVoice: Margaret."""

from typing import Literal

from pydantic import BaseModel, Field, field_validator


class HistoryMessage(BaseModel):
    role: str = Field(..., description="Message speaker role ('user' or 'assistant').")
    content: str = Field(..., min_length=1, description="Utterance text.")

    @field_validator("role")
    @classmethod
    def normalize_role(cls, value: str) -> str:
        normalized = value.strip().lower()
        if normalized in {"user", "student", "human"}:
            return "user"
        if normalized in {"assistant", "margaret", "model", "system", "safety"}:
            return "assistant"
        return "user"


class ChatRequest(BaseModel):
    session_id: str = Field(..., min_length=1, max_length=128)
    message: str = Field(..., min_length=1, max_length=2000)
    history: list[HistoryMessage] = Field(default_factory=list)
    trust_level: int = Field(default=45, ge=0, le=100)


class ChatResponse(BaseModel):
    mode: Literal["in_character", "safety_breakout"]
    reply: str = Field(..., min_length=1)
    trust_level: int = Field(..., ge=0, le=100)
    tone_detected: Literal["patient", "neutral", "rushed", "distressed"]
    emotional_state: str = Field(..., min_length=1, max_length=48)


class FeedbackRequest(BaseModel):
    history: list[HistoryMessage] = Field(default_factory=list)
    final_trust_level: int = Field(..., ge=0, le=100)
    safety_triggered: bool = False


class CategoryScore(BaseModel):
    score: int = Field(..., ge=0, le=100)
    summary: str = Field(..., min_length=1)


class FeedbackResponse(BaseModel):
    communication: CategoryScore
    consent: CategoryScore
    dignity: CategoryScore
    strength: str = Field(..., min_length=1)
    next_step: str = Field(..., min_length=1)


class HealthResponse(BaseModel):
    status: str
    service: str
    model: str
    api_key_configured: bool
