#!/usr/bin/env python3
"""Sync root .env into each app, then run auth, uploads, and the classifier."""

from __future__ import annotations

import os
import shutil
import signal
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(Path(__file__).parent))
from sync_env import sync  # noqa: E402

SERVICES = (
    ("auth-api", "backend/02-auth-workflow/backend", ["uv", "run", "auth-service"]),
    ("auth-ui", "backend/02-auth-workflow/frontend", ["npm", "run", "dev"]),
    ("mailer", "backend/02-auth-workflow/mailer", ["npm", "start"]),
    ("upload", "backend/12-file-upload", ["uv", "run", "upload-api"]),
    ("classifier", "ai/07-ticket-classifier", [
        "uv",
        "run",
        "uvicorn",
        "ticket_classifier.http:app",
        "--host",
        "127.0.0.1",
        "--port",
        "8003",
        "--reload",
    ]),
)

URLS = (
    "Auth UI      http://127.0.0.1:5173",
    "Auth API     http://127.0.0.1:8000/docs",
    "Mailer       http://127.0.0.1:8010/health",
    "Upload API   http://127.0.0.1:8002/docs",
    "Classifier   http://127.0.0.1:8003",
)


def which(name: str) -> None:
    if shutil.which(name) is None:
        raise SystemExit(f"{name} is not on PATH")


def setup() -> None:
    which("uv")
    which("npm")
    steps = (
        ("backend/02-auth-workflow/backend", ["uv", "sync", "--dev"], "backend/02-auth-workflow/backend/.venv"),
        ("backend/12-file-upload", ["uv", "sync", "--dev"], "backend/12-file-upload/.venv"),
        ("ai/07-ticket-classifier", ["uv", "sync", "--dev"], "ai/07-ticket-classifier/.venv"),
        ("backend/02-auth-workflow/frontend", ["npm", "install"], "backend/02-auth-workflow/frontend/node_modules"),
        ("backend/02-auth-workflow/mailer", ["npm", "install"], "backend/02-auth-workflow/mailer/node_modules"),
    )
    for rel, cmd, marker in steps:
        if (ROOT / marker).exists() and "--setup" not in sys.argv:
            continue
        print(f"$ {' '.join(cmd)}  ({rel})")
        subprocess.run(cmd, cwd=ROOT / rel, check=True)


def start(name: str, rel: str, cmd: list[str], env: dict[str, str]) -> subprocess.Popen:
    process = subprocess.Popen(
        cmd,
        cwd=ROOT / rel,
        env=env,
        start_new_session=True,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
        bufsize=1,
    )
    assert process.stdout is not None
    return process


def pump(name: str, process: subprocess.Popen) -> None:
    assert process.stdout is not None
    for line in process.stdout:
        sys.stdout.write(f"[{name}] {line}")
        sys.stdout.flush()


def main() -> None:
    print("syncing .env from repo root")
    values = sync()
    setup()
    child_env = os.environ.copy()
    child_env.update(values)
    child_env.setdefault("PORT", values.get("MAIL_PORT", "8010"))

    print("\nStarting all apps. Ctrl+C stops them.\n")
    for line in URLS:
        print(f"  {line}")
    print()

    processes: list[tuple[str, subprocess.Popen]] = []
    for name, rel, cmd in SERVICES:
        processes.append((name, start(name, rel, cmd, child_env)))

    import threading

    for name, process in processes:
        threading.Thread(target=pump, args=(name, process), daemon=True).start()

    stopping = False

    def stop(*_args) -> None:
        nonlocal stopping
        if stopping:
            return
        stopping = True
        print("\nstopping…")
        for name, process in processes:
            if process.poll() is None:
                try:
                    os.killpg(process.pid, signal.SIGTERM)
                except ProcessLookupError:
                    pass
        deadline = time.time() + 5
        for _, process in processes:
            remaining = max(0, deadline - time.time())
            try:
                process.wait(timeout=remaining)
            except subprocess.TimeoutExpired:
                try:
                    os.killpg(process.pid, signal.SIGKILL)
                except ProcessLookupError:
                    pass

    signal.signal(signal.SIGINT, stop)
    signal.signal(signal.SIGTERM, stop)

    try:
        while not stopping:
            for name, process in processes:
                code = process.poll()
                if code is not None and not stopping:
                    print(f"[{name}] exited {code}")
                    stop()
                    raise SystemExit(code or 1)
            time.sleep(0.2)
    finally:
        stop()


if __name__ == "__main__":
    main()
