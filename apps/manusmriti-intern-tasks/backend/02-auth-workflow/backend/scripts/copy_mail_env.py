"""Copy EMAIL_* from the current process env onto manusmriti-mail-api. Prints no values."""

from __future__ import annotations

import os
import subprocess
import sys

SCOPE = "sreecharan-desus-projects"
PROJECT = "manusmriti-mail-api"
NAMES = ("EMAIL_USER", "EMAIL_PASS", "EMAIL_FROM", "SMTP_HOST", "SMTP_PORT")


def main() -> int:
    user = (os.getenv("EMAIL_USER") or "").strip()
    password = (os.getenv("EMAIL_PASS") or "").strip()
    if not user or "@" not in user or not password:
        print("skip: EMAIL_USER is not a mailbox or EMAIL_PASS is empty")
        return 0
    copied = 0
    for name in NAMES:
        value = (os.getenv(name) or "").strip()
        if not value:
            print(f"skip {name}: empty")
            continue
        for env_name in ("production", "preview"):
            cmd = [
                "vercel",
                "env",
                "add",
                name,
                env_name,
                "--project",
                PROJECT,
                "--scope",
                SCOPE,
                "--force",
                "--yes",
                "--sensitive",
            ]
            proc = subprocess.run(cmd, input=value, text=True, capture_output=True)
            if proc.returncode != 0:
                print(f"fail {name} {env_name}")
                return 1
            copied += 1
        print(f"copied {name}")
    print(f"done copied_targets={copied}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
