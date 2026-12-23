"""Application configuration loaded from environment variables and .env."""

from dataclasses import dataclass, field
from pathlib import Path
import os

from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parent.parent
ENV_PATH = BACKEND_DIR / ".env"

# Load backend/.env if present; fallback to process environment.
load_dotenv(dotenv_path=ENV_PATH, override=False)


@dataclass(frozen=True)
class Settings:
    app_name: str = "CareVoice: Margaret API"
    app_version: str = "1.0.0"
    llm_provider_override: str = field(
        default_factory=lambda: os.getenv("LLM_PROVIDER", "").strip().lower()
    )
    groq_model: str = field(
        default_factory=lambda: os.getenv("GROQ_MODEL", "openai/gpt-oss-120b").strip()
    )
    groq_api_key: str = field(
        default_factory=lambda: os.getenv("GROQ_API_KEY", "").strip()
    )
    gemini_model: str = field(
        default_factory=lambda: os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite").strip()
    )
    gemini_api_key: str = field(
        default_factory=lambda: (
            os.getenv("GEMINI_API_KEY", "") or os.getenv("GOOGLE_API_KEY", "")
        ).strip()
    )
    cors_origins: tuple[str, ...] = (
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    )

    @property
    def is_groq_configured(self) -> bool:
        return bool(self.groq_api_key) and self.groq_api_key != "your_key_here"

    @property
    def is_gemini_configured(self) -> bool:
        return bool(self.gemini_api_key) and self.gemini_api_key != "your_key_here"

    @property
    def active_provider(self) -> str:
        if self.llm_provider_override in {"groq", "gemini"}:
            return self.llm_provider_override
        if self.is_groq_configured:
            return "groq"
        return "gemini"

    @property
    def active_model(self) -> str:
        return self.groq_model if self.active_provider == "groq" else self.gemini_model

    @property
    def is_api_key_configured(self) -> bool:
        return (
            self.is_groq_configured
            if self.active_provider == "groq"
            else self.is_gemini_configured
        )


def get_settings() -> Settings:
    return Settings()
