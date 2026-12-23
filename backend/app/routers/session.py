"""Async session endpoints: POST /api/chat and POST /api/feedback."""

from fastapi import APIRouter, HTTPException, status

from app.schemas import ChatRequest, ChatResponse, FeedbackRequest, FeedbackResponse
from app.services.gemini_service import (
    GeminiConfigError,
    GeminiServiceError,
    generate_chat_reply,
    generate_session_feedback,
)

router = APIRouter(prefix="/api", tags=["session"])


@router.post("/chat", response_model=ChatResponse)
async def chat_with_margaret(payload: ChatRequest) -> ChatResponse:
    """Process one student utterance asynchronously and return reply or safety breakout."""
    try:
        return await generate_chat_reply(payload)
    except GeminiConfigError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    except GeminiServiceError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=str(exc),
        ) from exc


@router.post("/feedback", response_model=FeedbackResponse)
async def session_feedback(payload: FeedbackRequest) -> FeedbackResponse:
    """Evaluate the full session transcript asynchronously."""
    try:
        return await generate_session_feedback(payload)
    except GeminiConfigError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    except GeminiServiceError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=str(exc),
        ) from exc
