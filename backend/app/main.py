"""FastAPI entrypoint for CareVoice: Margaret."""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.routers.session import router as session_router
from app.schemas import HealthResponse
from app.services.gemini_service import init_clients

settings = get_settings()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_clients()
    yield


app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description="Voice-based AI aged-care student training simulator API.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=list(settings.cors_origins),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(session_router)


@app.get("/health", response_model=HealthResponse, tags=["health"])
def health_check() -> HealthResponse:
    """Check service liveness and whether the active LLM API key is configured."""
    current = get_settings()
    return HealthResponse(
        status="ok",
        service="carevoice-margaret",
        model=current.active_model,
        api_key_configured=current.is_api_key_configured,
    )
