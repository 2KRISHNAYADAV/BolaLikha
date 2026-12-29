"""Server configuration loaded from environment variables / root .env file.

The Sarvam API key lives only on the server and is marked repr=False so it
never leaks into logs or tracebacks.
"""

from pathlib import Path

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

REPO_ROOT = Path(__file__).resolve().parents[3]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(REPO_ROOT / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    sarvam_api_key: str = Field(default="", repr=False)
    sarvam_base_url: str = "https://api.sarvam.ai"

    # Models (verified against docs.sarvam.ai)
    sarvam_stt_model: str = "saaras:v4"
    sarvam_stt_mode: str = "codemix"
    sarvam_chat_model: str = "sarvam-105b"
    sarvam_prism_model: str = "sarvam-prism"
    sarvam_tts_model: str = "bulbul:v4-flash"
    sarvam_tts_speaker: str = "simran_hi_conversation"
    sarvam_translate_model: str = "sarvam-translate:v1"
    sarvam_dictate_model: str = "dictate-v1"

    # Server & storage
    app_env: str = "dev"
    host: str = "0.0.0.0"
    port: int = 8000
    data_dir: Path = REPO_ROOT / "data"
    max_upload_mb: int = 50
    max_doc_pages: int = 150
    sync_stt_max_seconds: int = 30

    # HTTP resilience
    sarvam_timeout_seconds: float = 60.0
    sarvam_max_retries: int = 3
    sarvam_retry_base_seconds: float = 1.0

    @field_validator("data_dir", mode="after")
    @classmethod
    def resolve_data_dir(cls, value: Path) -> Path:
        # Resolve relative DATA_DIR (e.g. DATA_DIR=data in .env) against repo root
        # so running uvicorn from backend/ and scripts from root share one folder.
        return value if value.is_absolute() else (REPO_ROOT / value).resolve()

    @property
    def db_path(self) -> Path:
        return self.data_dir / "bolalikha.db"

    @property
    def uploads_dir(self) -> Path:
        return self.data_dir / "uploads"

    def require_api_key(self) -> str:
        """Return the configured Sarvam API key or raise a clear error."""
        key = self.sarvam_api_key.strip()
        if not key or key == "your_sarvam_api_key_here":
            raise RuntimeError(
                "SARVAM_API_KEY is missing. Copy .env.example to .env and add your Sarvam API key."
            )
        return key


def get_settings() -> Settings:
    """Create a fresh Settings instance (easy to override in tests)."""
    return Settings()
