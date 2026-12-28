#!/usr/bin/env python3
"""Copy keys from the repo-root .env into each app's .env. Prints names only."""

from __future__ import annotations

from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
HEADER = (
    "# Generated from the repo-root .env by scripts/sync_env.py\n"
    "# Edit that file, then run: python3 scripts/sync_env.py\n\n"
)

TARGETS: dict[str, tuple[str, ...]] = {
    "backend/02-auth-workflow/backend": (
        "AUTH_JWT_SECRET",
        "AUTH_DB_PATH",
        "AUTH_CORS_ORIGINS",
        "AUTH_UI_URL",
        "AUTH_TOKEN_HOURS",
        "AUTH_VERIFY_HOURS",
        "MONGO_URI",
        "MAIL_PROVIDER",
        "MAIL_API_URL",
        "MAIL_API_SECRET",
        "EMAIL_USER",
        "EMAIL_PASS",
        "EMAIL_FROM",
        "SMTP_HOST",
        "SMTP_PORT",
    ),
    "backend/02-auth-workflow/mailer": (
        "EMAIL_USER",
        "EMAIL_PASS",
        "EMAIL_FROM",
        "SMTP_HOST",
        "SMTP_PORT",
        "MAIL_API_SECRET",
        "PORT",
    ),
    "backend/02-auth-workflow/frontend": ("VITE_API_URL",),
    "backend/12-file-upload": (
        "MONGO_URI",
        "UPLOAD_DB_PATH",
        "UPLOAD_STORAGE_DIR",
        "UPLOAD_CORS_ORIGINS",
    ),
    "ai/07-ticket-classifier": (
        "GEMINI_API_KEY",
        "GROQ_API_KEY",
        "OPENAI_API_KEY",
        "GEMINI_MODEL",
        "GROQ_MODEL",
        "OPENAI_MODEL",
        "CLASSIFY_LOCK_PATH",
        "CLASSIFY_LOCK_TIMEOUT",
    ),
}

ALIASES = {"PORT": "MAIL_PORT"}


def parse_env(path: Path) -> dict[str, str]:
    values: dict[str, str] = {}
    if not path.is_file():
        return values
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
        if key:
            values[key] = value
    return values


def dump_env(values: dict[str, str], keys: tuple[str, ...]) -> str:
    lines = [HEADER]
    for key in keys:
        source = ALIASES.get(key, key)
        lines.append(f"{key}={_quote(values.get(source, ''))}\n")
    return "".join(lines)


def _quote(value: str) -> str:
    if value and any(ch in value for ch in ' \n\t#"\''):
        escaped = value.replace("\\", "\\\\").replace('"', '\\"')
        return f'"{escaped}"'
    return value


def _empty(value: str) -> bool:
    return value.strip() in {"", "CHANGE_ME", "replace-me", "placeholder"}


def ensure_root_env() -> Path:
    dest = ROOT / ".env"
    example = ROOT / ".env.example"
    if not dest.is_file():
        dest.write_text(example.read_text(encoding="utf-8"), encoding="utf-8")
        print("wrote .env from .env.example")
    return dest


def merge_example_defaults(root_values: dict[str, str]) -> None:
    for key, value in parse_env(ROOT / ".env.example").items():
        if _empty(root_values.get(key, "")) and not _empty(value):
            root_values[key] = value


def absorb_from_apps(root_values: dict[str, str]) -> list[str]:
    imported: list[str] = []
    for rel, keys in TARGETS.items():
        child = parse_env(ROOT / rel / ".env")
        if not child:
            continue
        for key in keys:
            source = ALIASES.get(key, key)
            if not _empty(root_values.get(source, "")):
                continue
            incoming = child.get(key, "")
            if _empty(incoming):
                continue
            root_values[source] = incoming
            imported.append(f"{source} <- {rel}")
    return imported


def write_root(path: Path, values: dict[str, str]) -> None:
    example = parse_env(ROOT / ".env.example")
    keys = list(example.keys())
    for key in values:
        if key not in keys:
            keys.append(key)
    path.write_text(dump_env(values, tuple(keys)).replace(HEADER, "# Root env. Do not commit.\n\n"), encoding="utf-8")


def sync() -> dict[str, str]:
    dest = ensure_root_env()
    values = parse_env(dest)
    before = dict(values)
    merge_example_defaults(values)
    imported = absorb_from_apps(values)
    if imported or values != before:
        write_root(dest, values)
        if imported:
            print("filled empty root keys from app .env files:")
            for item in imported:
                print(f"  {item}")
    for rel, keys in TARGETS.items():
        path = ROOT / rel / ".env"
        path.write_text(dump_env(values, keys), encoding="utf-8")
        print(f"wrote {rel}/.env ({len(keys)} keys)")
    return values


def main() -> None:
    sync()


if __name__ == "__main__":
    main()
