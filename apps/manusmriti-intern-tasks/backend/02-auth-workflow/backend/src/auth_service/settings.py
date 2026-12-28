from __future__ import annotations

import os
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def _load_env(path: Path) -> None:
    if not path.is_file():
        return
    for raw in path.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        if line.startswith("export "):
            line = line[7:]
        key, _, value = line.partition("=")
        key = key.strip()
        value = value.strip()
        if len(value) >= 2 and value[0] == value[-1] and value[0] in {"'", '"'}:
            value = value[1:-1]
        if key and key not in os.environ and value:
            os.environ[key] = value


_load_env(ROOT / ".env")

DB_PATH = Path(os.getenv("AUTH_DB_PATH", ROOT / "auth.sqlite"))
JWT_SECRET = os.getenv("AUTH_JWT_SECRET", "dev-only-change-me")
JWT_ALG = "HS256"
TOKEN_HOURS = int(os.getenv("AUTH_TOKEN_HOURS", "12"))
CORS_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        "AUTH_CORS_ORIGINS",
        "http://127.0.0.1:5173,http://localhost:5173,https://manusmriti-auth-ui.vercel.app",
    ).split(",")
    if origin.strip()
]
CORS_ORIGIN_REGEX = os.getenv("AUTH_CORS_ORIGIN_REGEX", r"https://([a-z0-9-]+\.)*vercel\.app")
AUTH_UI_URL = os.getenv("AUTH_UI_URL", "https://manusmriti-auth-ui.vercel.app").rstrip("/")
VERIFY_HOURS = int(os.getenv("AUTH_VERIFY_HOURS", "24"))
