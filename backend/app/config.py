"""Application configuration loaded from environment variables."""

from functools import lru_cache
import os
from pathlib import Path


BASE_DIR = Path(__file__).resolve().parent.parent


class Settings:
    """Centralized configuration for the LAUNDRYX academic prototype backend."""

    def __init__(self) -> None:
        self.app_name: str = os.getenv(
            "LAUNDRYX_APP_NAME", "LAUNDRYX - Smart Hostel Laundry API"
        )
        self.environment: str = os.getenv("LAUNDRYX_ENV", "development")
        raw_db_path = os.getenv("LAUNDRYX_DB_PATH", str(BASE_DIR / "data" / "laundryx.db"))
        self.db_path: Path = Path(raw_db_path)
        if not self.db_path.is_absolute():
            self.db_path = (BASE_DIR / self.db_path).resolve()

        raw_upload_dir = os.getenv("LAUNDRYX_UPLOAD_DIR", str(BASE_DIR / "uploads"))
        self.upload_dir: Path = Path(raw_upload_dir)
        if not self.upload_dir.is_absolute():
            self.upload_dir = (BASE_DIR / self.upload_dir).resolve()

        cors_raw = os.getenv(
            "LAUNDRYX_CORS_ORIGINS",
            "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173",
        )
        self.cors_origins: list[str] = [
            origin.strip() for origin in cors_raw.split(",") if origin.strip()
        ]
        self.session_ttl_hours: int = int(os.getenv("LAUNDRYX_SESSION_TTL_HOURS", "24"))
        self.demo_mode: bool = os.getenv("LAUNDRYX_DEMO_MODE", "true").lower() in (
            "1",
            "true",
            "yes",
        )

    def ensure_directories(self) -> None:
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        self.upload_dir.mkdir(parents=True, exist_ok=True)


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    settings = Settings()
    settings.ensure_directories()
    return settings
