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

DB_PATH = Path(os.getenv("UPLOAD_DB_PATH", ROOT / "uploads.sqlite"))
STORAGE_DIR = Path(os.getenv("UPLOAD_STORAGE_DIR", ROOT / "storage"))
MAX_BYTES = 5 * 1024 * 1024
CORS_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        "UPLOAD_CORS_ORIGINS",
        "http://127.0.0.1:5173,http://localhost:5173",
    ).split(",")
    if origin.strip()
]
CORS_ORIGIN_REGEX = os.getenv("UPLOAD_CORS_ORIGIN_REGEX", r"https://([a-z0-9-]+\.)*vercel\.app")
