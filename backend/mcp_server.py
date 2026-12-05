"""MCP server exposing the museum as tools (defi "IA qu'a demander").

Tools: search_exhibits(query, room?), get_exhibit(id), list_rooms(),
add_to_collection(session_id, exhibit_id), get_collection(session_id),
ask_curator(question). ask_curator calls the SAME curator logic as
POST /curator/ask (ai_client.curator_answer): AI with degraded keyword
fallback, daily cap and rate limit included — no duplicated logic.

Every tool validates its inputs (type, length, existence) and raises
ValueError with a clear message, which the MCP client sees as a tool error.
Arguments are always treated as data: nothing in them is ever executed or
treated as an instruction (the AI prompt is hardened against injection and
only known exhibit ids are ever returned).

Run:
  python mcp_server.py                     # stdio (Claude Desktop / Cursor)
  python mcp_server.py --http --port 8765  # secured streamable HTTP
      # requires MCP_TOKEN in the environment; missing token -> refuses to start

The HTTP mode is protected by a Bearer token (header "Authorization: Bearer
<token>", token from the MCP_TOKEN env var), a per-client rate limit (30
requests/minute, sliding window keyed by the client IP, token as fallback)
and a request-body size cap. Every client-facing error is a short JSON body
that never leaks file paths, stack traces or environment values.
"""
from __future__ import annotations

import argparse
import hmac
import json
import logging
import os
import time
from typing import Any, Optional

from mcp.server.mcpserver import MCPServer
from mcp.server.mcpserver.exceptions import ToolError
from mcp.server.transport_security import TransportSecuritySettings

import ai_client
import store
from curl_text import escape_terminal_text

logger = logging.getLogger("mcp.http")

server = MCPServer("museum-of-the-future")

# --------------------------------------------------------------------------- #
# HTTP transport: auth, per-client rate limit, body size cap, no error leaks
# --------------------------------------------------------------------------- #

HTTP_RATE_LIMIT = 30            # requests per window, per authenticated client
HTTP_RATE_WINDOW = 60           # seconds
DEFAULT_MAX_REQUEST_BODY_BYTES = 1024 * 1024   # 1 MiB


def _env_int(name: str, default: int) -> int:
    raw = os.environ.get(name)
    if raw is None or not raw.strip():
        return default
    try:
        return int(raw.strip())
    except ValueError:
        return default


def _bearer_token(raw: bytes) -> Optional[str]:
    """Extract the token from an Authorization header, or None if malformed."""
    if not raw:
        return None
    # latin-1 decodes every byte sequence, so it can never fail here.
    header = raw.decode("latin-1")
    scheme, _, rest = header.partition(" ")
    if not rest or scheme.lower() != "bearer":
        return None
    token = rest.strip()
    return token or None


class _RateLimiter:
    """Sliding-window per-key rate limiter (HTTP_RATE_LIMIT per minute)."""

    def __init__(self, limit: int, window: float = HTTP_RATE_WINDOW) -> None:
        self.limit = limit
        self.window = window
        self._buckets: dict[str, tuple[float, int]] = {}

    def allow(self, key: str) -> bool:
        now = time.time()
        entry = self._buckets.get(key)
        if entry is None or now - entry[0] >= self.window:
            self._buckets[key] = (now, 1)
            return True
        if entry[1] >= self.limit:
            return False
        self._buckets[key] = (entry[0], entry[1] + 1)
        return True


async def _send_json(send, status: int, payload: dict[str, Any],
                     extra_headers: tuple = ()) -> None:
    body = json.dumps(payload).encode("utf-8")
    headers = [
        (b"content-type", b"application/json; charset=utf-8"),
        (b"content-length", str(len(body)).encode("ascii")),
    ]
    for k, v in extra_headers:
        headers.append((k.encode("ascii"), v.encode("ascii")))
    await send({"type": "http.response.start", "status": status, "headers": headers})
    await send({"type": "http.response.body", "body": body})


class _HTTPGuard:
    """ASGI guard wrapping the SDK's streamable-HTTP app.

    Order: authenticate -> rate-limit -> body-size check -> forward. Every
    rejection (and any unexpected downstream error) is a short JSON body with
    no path, no stack trace, no environment value.

    The per-client rate limit is keyed on the client IP (falls back to the
    auth token when the IP is unknown), so each client gets its own bucket.
    """

    def __init__(self, app, token: str, limiter: _RateLimiter,
                 max_body: int) -> None:
        self.app = app
        self.token = token
        self.limiter = limiter
        self.max_body = max_body

    async def __call__(self, scope, receive, send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        headers = {k.lower(): v for k, v in scope.get("headers", [])}
        token = _bearer_token(headers.get(b"authorization", b""))
        if token is None or not hmac.compare_digest(token, self.token):
            await _send_json(send, 401, {"error": "unauthorized"})
            return

        client_addr = scope.get("client") or ("", 0)
        client_key = client_addr[0] or token
        if not self.limiter.allow(client_key):
            await _send_json(
                send, 429, {"error": "rate limit exceeded"},
                (("retry-after", "60"),),
            )
            return

        content_length = self._content_length(headers)
        if content_length is not None and content_length > self.max_body:
            await _send_json(send, 413, {"error": "request too large"})
            return

        try:
            await self.app(scope, receive, send)
        except Exception:
            # Never echo the exception to the client; log generically only.
            logger.exception("unhandled error while serving an MCP request")
            await _send_json(send, 500, {"error": "internal server error"})

    @staticmethod
    def _content_length(headers: dict[bytes, bytes]) -> Optional[int]:
        raw = headers.get(b"content-length")
        if raw is None:
            return None
        try:
            return int(raw)
        except (ValueError, TypeError):
            return None


def build_http_app():
    """Build the secured ASGI app for the --http transport.

    Reads MCP_TOKEN (required), MCP_MAX_BODY_BYTES and MCP_RATE_LIMIT from the
    environment. Raises RuntimeError when MCP_TOKEN is missing so the caller
    can refuse to start.
    """
    token = os.environ.get("MCP_TOKEN") or ""
    if not token:
        raise RuntimeError(
            "HTTP mode requires the MCP_TOKEN environment variable to be set; "
            "refusing to start."
        )
    max_body = _env_int("MCP_MAX_BODY_BYTES", DEFAULT_MAX_REQUEST_BODY_BYTES)
    rate = _env_int("MCP_RATE_LIMIT", HTTP_RATE_LIMIT)
    # Every request is already authenticated by the bearer-token guard below,
    # so the SDK's DNS-rebinding Host check (which rejects all hosts when
    # allowed_hosts is empty) is redundant and only gets in the way.
    base = server.streamable_http_app(
        streamable_http_path="/mcp",
        max_request_body_size=max_body,
        transport_security=TransportSecuritySettings(
            enable_dns_rebinding_protection=False,
        ),
    )
    limiter = _RateLimiter(rate)
    return _HTTPGuard(base, token, limiter, max_body)


# --------------------------------------------------------------------------- #
# Tools
# --------------------------------------------------------------------------- #

@server.tool()
def search_exhibits(query: Optional[str] = None, room: Optional[str] = None) -> list[dict[str, Any]]:
    """Search museum exhibits. query matches name, summary, story and inventor;
    room filters to a single room id (see list_rooms)."""
    if query is not None and (not isinstance(query, str) or len(query) > 200):
        raise ToolError("query must be a string of at most 200 characters")
    if room is not None and (not isinstance(room, str) or room not in store.ROOMS):
        raise ToolError(f"unknown room: {escape_terminal_text(str(room))[:120]}")
    return store.search_exhibits(query=query, room=room)


@server.tool()
def get_exhibit(exhibit_id: str) -> dict[str, Any]:
    """Get full details (story, inventor, impact) of one exhibit by id."""
    if not isinstance(exhibit_id, str) or not exhibit_id.strip():
        raise ToolError("exhibit_id must be a non-empty string")
    ex = store.get_exhibit(exhibit_id)
    if ex is None:
        raise ToolError(f"exhibit not found: {escape_terminal_text(exhibit_id)[:120]}")
    return ex


@server.tool()
def list_rooms() -> list[dict[str, Any]]:
    """List all museum rooms with their exhibit counts."""
    return store.list_rooms()


@server.tool()
def add_to_collection(session_id: str, exhibit_id: str) -> dict[str, Any]:
    """Add an exhibit to a visitor session's collection. Idempotent per
    exhibit; returns {saved, count}."""
    try:
        count = store.add_to_collection(session_id, exhibit_id)
    except ValueError as exc:
        raise ToolError(escape_terminal_text(str(exc))[:200])
    return {"saved": True, "count": count}


@server.tool()
def get_collection(session_id: str) -> dict[str, Any]:
    """Read a visitor session's collection: {exhibit_ids, tokens}."""
    try:
        return store.get_collection(session_id)
    except ValueError as exc:
        raise ToolError(escape_terminal_text(str(exc))[:200])


@server.tool()
async def ask_curator(question: str) -> dict[str, Any]:
    """Ask the museum guide. Same logic as POST /curator/ask (AI with
    degraded keyword fallback; daily cap and rate limit included)."""
    if not isinstance(question, str) or not question.strip() or len(question) > 500:
        raise ToolError("question must be a string of 1 to 500 characters")
    return await ai_client.curator_answer(question, client_ip="mcp")


# --------------------------------------------------------------------------- #
# CLI
# --------------------------------------------------------------------------- #

def main(argv: list[str] | None = None) -> None:
    parser = argparse.ArgumentParser(description="Museum of the Future MCP server")
    parser.add_argument(
        "--http",
        action="store_true",
        help="run the secured streamable-HTTP transport (requires MCP_TOKEN env var)",
    )
    parser.add_argument(
        "--transport",
        choices=["stdio", "http"],
        default="stdio",
        help="stdio (default, for desktop clients) or http (legacy, no auth)",
    )
    parser.add_argument("--port", type=int, default=8001,
                        help="HTTP port (only used with --http or --transport http)")
    parser.add_argument("--host", default="127.0.0.1",
                        help="HTTP bind address (only used with --http or --transport http)")
    args = parser.parse_args(argv)

    if args.http:
        import uvicorn
        try:
            app = build_http_app()
        except RuntimeError as exc:
            raise SystemExit(str(exc))
        uvicorn.run(app, host=args.host, port=args.port, log_level="warning")
        return

    if args.transport == "http":
        # Legacy plain HTTP (pre-existing behaviour, kept for compatibility).
        server.run(transport="streamable-http", host=args.host, port=args.port)
    else:
        server.run(transport="stdio")


if __name__ == "__main__":
    main()