"""Command line interface."""

from __future__ import annotations

import argparse
import json
import re
import sys

from .core import (
    AUTO,
    INDIAN,
    INTERNATIONAL,
    SYSTEMS,
    AmbiguousSystemError,
    ConversionError,
    Result,
    convert,
)

_ANSWERS = {
    "1": INDIAN, "i": INDIAN, "indian": INDIAN,
    "2": INTERNATIONAL, "n": INTERNATIONAL, "international": INTERNATIONAL,
    "f": INTERNATIONAL, "foreign": INTERNATIONAL,
}  # fmt: skip


def _parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="numwords",
        description="Write numbers out in English words, Indian or international.",
        epilog="With no number, reads one per line from stdin.",
    )
    parser.add_argument("number", nargs="?", help="such as 12,34,567 or -1234.50")
    parser.add_argument("-s", "--system", choices=SYSTEMS, default=AUTO)
    parser.add_argument("--json", action="store_true", help="print JSON")
    parser.add_argument("-o", "--output", metavar="FILE", help="also save to FILE")
    return parser


def _prompt(error: AmbiguousSystemError) -> str | None:
    """Ask which system to use. Prompts go to stderr so stdout stays clean."""
    print(
        "This number reads differently in each system:\n"
        f"  1) indian         {error.choices[INDIAN]}\n"
        f"  2) international  {error.choices[INTERNATIONAL]}",
        file=sys.stderr,
    )
    while True:
        print("Choose 1 or 2 (or i / f): ", end="", file=sys.stderr, flush=True)
        answer = sys.stdin.readline()
        if not answer:
            return None
        system = _ANSWERS.get(answer.strip().lower())
        if system:
            return system


def _convert(value: str, system: str, interactive: bool) -> Result:
    try:
        return convert(value, system)
    except AmbiguousSystemError as error:
        chosen = _prompt(error) if interactive else None
        if chosen is None:
            raise
        return convert(value, chosen)


def _lines(interactive: bool):
    """Yield one number per line without reading ahead of any prompt."""
    while True:
        if interactive:
            print("number> ", end="", file=sys.stderr, flush=True)
        line = sys.stdin.readline()
        if not line or (interactive and line.strip() in ("q", "quit", "exit")):
            return
        if line.strip():
            yield line.rstrip("\r\n")


def main(argv: list[str] | None = None) -> int:
    argv = sys.argv[1:] if argv is None else argv
    # argparse would read "-1,234" as an option. A leading space prevents that,
    # and the converter strips it.
    argv = [f" {a}" if re.match(r"-[0-9.,]", a) else a for a in argv]
    args = _parser().parse_args(argv)

    interactive = sys.stdin is not None and sys.stdin.isatty()
    values = [args.number] if args.number is not None else _lines(interactive)

    outputs: list[str] = []
    status = 0
    try:
        for value in values:
            try:
                result = _convert(value, args.system, interactive)
            except AmbiguousSystemError as error:
                print(f"error: {error} Pass --system.", file=sys.stderr)
                status = max(status, 2)
                continue
            except ConversionError as error:
                print(f"error: {error}", file=sys.stderr)
                status = max(status, 1)
                continue
            if args.json:
                data = result.to_dict()
                del data["report"]
                text = json.dumps(data) + "\n"
            else:
                text = ("\n" if outputs else "") + result.report()
            print(text, end="", flush=True)
            outputs.append(text)
    except KeyboardInterrupt:
        print(file=sys.stderr)
        return 130

    if args.output and outputs:
        try:
            with open(args.output, "w", encoding="utf-8") as handle:
                handle.writelines(outputs)
        except OSError as error:
            print(f"error: cannot write {args.output}: {error}", file=sys.stderr)
            return 1
    return status
