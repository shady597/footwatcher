from pydantic_settings import BaseSettings
from pathlib import Path
import json


class Settings(BaseSettings):
    app_name: str = "pitch-replay-api"
    debug: bool = True
    host: str = "0.0.0.0"
    port: int = 8000
    database_url: str = "sqlite:///./payments.db"
    cors_origins: str = "*"
    upload_dir: Path = Path("uploads")

    @property
    def cors_origins_list(self) -> list[str]:
        raw = (self.cors_origins or "").strip()
        if not raw or raw == "*":
            return ["*"]
        if raw.startswith("["):
            try:
                parsed = json.loads(raw)
                if isinstance(parsed, list):
                    return [str(o).strip().rstrip("/") for o in parsed if str(o).strip()]
            except json.JSONDecodeError:
                pass
        return [o.strip().rstrip("/") for o in raw.split(",") if o.strip()]
    processing_dir: Path = Path("processing")
    output_dir: Path = Path("outputs")
    max_upload_mb: int = 500
    allowed_extensions: list[str] = [".mp4", ".mov", ".avi", ".mkv"]

    # Supabase Auth
    supabase_url: str = "https://hqobyhbwfboyspnuyhau.supabase.co"
    supabase_anon_key: str = "sb_publishable_wl0jFNE7Y314ZaOR7-AefA_yELKAJ_P"
    supabase_service_role_key: str = ""

    # Daraja M-Pesa (Safaricom Kenya)
    daraja_consumer_key: str = ""
    daraja_consumer_secret: str = ""
    daraja_shortcode: str = ""
    daraja_passkey: str = ""
    daraja_environment: str = "sandbox"
    daraja_callback_url: str = ""

    class Config:
        env_file = ".env"


settings = Settings()
