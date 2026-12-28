"""A small local web server for the browser UI. Standard library only."""

from __future__ import annotations

import argparse
import json
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from importlib import resources

from .core import AmbiguousSystemError, ConversionError, convert

MAX_BODY_BYTES = 100_000

_FILES = {
    "/": ("index.html", "text/html; charset=utf-8"),
    "/app.js": ("app.js", "text/javascript; charset=utf-8"),
    "/style.css": ("style.css", "text/css; charset=utf-8"),
}
_HEADERS = {
    "Content-Security-Policy": (
        "default-src 'self'; img-src data:; frame-ancestors 'none'"
    ),
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
    "Cache-Control": "no-store",
}


class Handler(BaseHTTPRequestHandler):
    server_version = "numwords"
    timeout = 10

    def do_GET(self):
        path = self.path.split("?", 1)[0]
        if path not in _FILES:
            return self._json(HTTPStatus.NOT_FOUND, {"error": "Not found."})
        name, content_type = _FILES[path]
        body = resources.files("numwords").joinpath("static", name).read_bytes()
        self._send(HTTPStatus.OK, content_type, body)

    def do_POST(self):
        if self.path != "/api/convert":
            return self._json(HTTPStatus.NOT_FOUND, {"error": "Not found."})
        try:
            length = int(self.headers.get("Content-Length", ""))
        except ValueError:
            length = -1
        if length < 0:
            return self._json(HTTPStatus.BAD_REQUEST, {"error": "Bad request."})
        if length > MAX_BODY_BYTES:
            self.close_connection = True
            return self._json(
                HTTPStatus.REQUEST_ENTITY_TOO_LARGE,
                {"error": "Too long for the web page. Use the command line."},
            )
        try:
            data = json.loads(self.rfile.read(length))
            value, system = data["value"], data.get("system", "auto")
            if not isinstance(value, str) or not isinstance(system, str):
                raise TypeError
        except (ValueError, TypeError, KeyError, RecursionError):
            return self._json(HTTPStatus.BAD_REQUEST, {"error": "Bad request."})

        try:
            payload = convert(value, system).to_dict()
        except ConversionError as error:
            payload = {"error": str(error), "code": error.code}
            if isinstance(error, AmbiguousSystemError):
                payload["choices"] = error.choices
            return self._json(HTTPStatus.UNPROCESSABLE_ENTITY, payload)
        self._json(HTTPStatus.OK, payload)

    def _json(self, status: HTTPStatus, payload: dict):
        body = json.dumps(payload).encode()
        self._send(status, "application/json; charset=utf-8", body)

    def _send(self, status: HTTPStatus, content_type: str, body: bytes):
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        for name, value in _HEADERS.items():
            self.send_header(name, value)
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, format, *args):
        pass  # keep the numbers people type out of the terminal


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        prog="numwords-web", description="Serve the numwords web page."
    )
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8000)
    args = parser.parse_args(argv)
    try:
        server = ThreadingHTTPServer((args.host, args.port), Handler)
    except (OSError, OverflowError) as error:
        parser.error(f"cannot listen on {args.host}:{args.port}: {error}")
    print(f"numwords is at http://{args.host}:{server.server_port}  (Ctrl+C to stop)")
    with server:
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
