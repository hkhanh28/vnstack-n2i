"""Secured streamable-HTTP transport of the MCP server.

Covers: missing/wrong token -> 401, good token works, per-client rate limit
-> 429, oversized input -> 413, no path/stack-trace leakage, the CLI token
gate (refuse to start without MCP_TOKEN), and a real `--http` subprocess boot
over TCP.

The SDK's streamable-HTTP app only serves after its session manager's task
group is started (`server.session_manager.run()`), so in-process tests drive
the built app through that lifecycle and httpx's ASGITransport.
"""
import asyncio
import json
import os
import socket
import subprocess
import sys
import time
from contextlib import asynccontextmanager
from pathlib import Path

import httpx
import pytest

import mcp_server
from mcp_server import _HTTPGuard, _RateLimiter

BACKEND = Path(__file__).resolve().parent.parent
SERVER = BACKEND / "mcp_server.py"

URL = "http://127.0.0.1/mcp"
INIT = json.dumps({
    "jsonrpc": "2.0", "id": 1, "method": "initialize",
    "params": {
        "protocolVersion": "2025-03-26", "capabilities": {},
        "clientInfo": {"name": "pytest", "version": "0"},
    },
})
JSON_HEAD = {"Content-Type": "application/json",
             "Accept": "application/json, text/event-stream"}


@pytest.fixture(autouse=True)
def _clean_env(monkeypatch):
    store = __import__("store")
    store._SESSIONS.clear()
    for var in ("MCP_TOKEN", "MCP_RATE_LIMIT", "MCP_MAX_BODY_BYTES"):
        monkeypatch.delenv(var, raising=False)


@asynccontextmanager
async def _client(token, rate=None, maxbody=None):
    """Build a fresh secured app (fresh rate-limit bucket) inside an HTTP
    context and yield an ASGI client against it."""
    os.environ["MCP_TOKEN"] = token
    if rate is not None:
        os.environ["MCP_RATE_LIMIT"] = str(rate)
    if maxbody is not None:
        os.environ["MCP_MAX_BODY_BYTES"] = str(maxbody)
    app = mcp_server.build_http_app()
    manager = mcp_server.server.session_manager
    async with manager.run():
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app)) as c:
            yield c


def _reset_app():
    """Give build_http_app() a fresh deterministic environment."""
    os.environ["MCP_TOKEN"] = "tok"
    os.environ["MCP_RATE_LIMIT"] = "30"
    os.environ["MCP_MAX_BODY_BYTES"] = "1048576"


# --------------------------------------------------------------------------- #
# Auth
# --------------------------------------------------------------------------- #

def test_missing_token_returns_401_no_leak():
    async def scenario():
        async with _client("tok") as c:
            resp = await c.post(URL, content=INIT, headers=JSON_HEAD)
            assert resp.status_code == 401
            assert resp.json() == {"error": "unauthorized"}
            # nothing about a path, a stack trace, or a token value leaks
            body = resp.text
            assert "Traceback" not in body and "error" in body
            assert "/" not in body.split("{")[1].split("}")[0].strip()
            assert "tok" not in body
    asyncio.run(scenario())


def test_wrong_token_returns_401_no_leak():
    async def scenario():
        async with _client("secret-token") as c:
            resp = await c.post(
                URL, content=INIT,
                headers={**JSON_HEAD, "Authorization": "Bearer wrong"},
            )
            assert resp.status_code == 401
            assert resp.json() == {"error": "unauthorized"}
            assert "secret-token" not in resp.text
    asyncio.run(scenario())


def test_good_token_initializes():
    async def scenario():
        async with _client("secret-token") as c:
            resp = await c.post(
                URL, content=INIT,
                headers={**JSON_HEAD, "Authorization": "Bearer secret-token"},
            )
            assert resp.status_code == 200
            assert '"result"' in resp.text or "result" in resp.text
            assert "error" not in resp.text
    asyncio.run(scenario())


# --------------------------------------------------------------------------- #
# Rate limit (per client token)
# --------------------------------------------------------------------------- #

def test_rate_limit_returns_429_for_fourth_request():
    async def scenario():
        async with _client("rate-tok", rate=3) as c:
            headers = {**JSON_HEAD, "Authorization": "Bearer rate-tok"}
            codes = []
            for _ in range(4):
                resp = await c.post(URL, content=INIT, headers=headers)
                codes.append(resp.status_code)
            assert codes[:3] == [200, 200, 200]
            assert codes[3] == 429
            limited = await c.post(URL, content=INIT, headers=headers)
            assert limited.status_code == 429
            assert limited.json() == {"error": "rate limit exceeded"}
            assert limited.headers.get("retry-after") == "60"
    asyncio.run(scenario())


def test_rate_limit_is_per_client_not_global():
    """Two distinct client IPs each get their own bucket on the same server."""
    async def scenario():
        os.environ["MCP_TOKEN"] = "a"
        os.environ["MCP_RATE_LIMIT"] = "1"
        os.environ["MCP_MAX_BODY_BYTES"] = "1048576"
        app = mcp_server.build_http_app()
        manager = mcp_server.server.session_manager
        async with manager.run():
            h = {**JSON_HEAD, "Authorization": "Bearer a"}
            async with httpx.AsyncClient(
                    transport=httpx.ASGITransport(app=app, client=("10.0.0.1", 1000))) as a:
                assert (await a.post(URL, content=INIT, headers=h)).status_code == 200
                assert (await a.post(URL, content=INIT, headers=h)).status_code == 429
            # A different client IP is NOT limited by the first client's bucket.
            async with httpx.AsyncClient(
                    transport=httpx.ASGITransport(app=app, client=("10.0.0.2", 2000))) as b:
                assert (await b.post(URL, content=INIT, headers=h)).status_code == 200
    asyncio.run(scenario())


# --------------------------------------------------------------------------- #
# Input size validation
# --------------------------------------------------------------------------- #

def test_oversized_input_rejected():
    async def scenario():
        async with _client("size-tok", maxbody=256) as c:
            resp = await c.post(
                URL, content="x" * 2000,
                headers={"Authorization": "Bearer size-tok"},
            )
            assert resp.status_code == 413
            assert resp.json() == {"error": "request too large"}
    asyncio.run(scenario())


# --------------------------------------------------------------------------- #
# Error containment (no path / no stack trace to the client)
# --------------------------------------------------------------------------- #

def test_guard_never_leaks_downstream_errors():
    async def boom(scope, receive, send):
        raise RuntimeError("secret internal detail")

    async def scenario():
        guard = _HTTPGuard(boom, "tok", _RateLimiter(10), 10 ** 6)
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=guard)) as c:
            ok = await c.post(URL, content=INIT,
                              headers={"Authorization": "Bearer tok"})
            assert ok.status_code == 500
            assert ok.json() == {"error": "internal server error"}
            assert "secret internal detail" not in ok.text
            assert "Traceback" not in ok.text
            assert "boom" not in ok.text
            bad = await c.post(URL, content=INIT, headers={})
            assert bad.status_code == 401
    asyncio.run(scenario())


def test_guard_passes_non_http_scopes_through():
    async def downstream(scope, receive, send):
        scope["seen"] = True
        return None

    async def scenario():
        guard = _HTTPGuard(downstream, "tok", _RateLimiter(10), 10 ** 6)
        scope = {"type": "lifespan", "seen": False}
        await guard(scope, None, None)
        assert scope["seen"] is True
    asyncio.run(scenario())


# --------------------------------------------------------------------------- #
# CLI: token gate + transport wiring
# --------------------------------------------------------------------------- #

def test_http_mode_refuses_to_start_without_token():
    # main() must SystemExit before it ever reaches uvicorn.run().
    with pytest.raises(SystemExit) as exc:
        mcp_server.main(["--http", "--port", "8765"])
    assert "MCP_TOKEN" in str(exc.value)


def test_http_mode_wires_http_flag_and_port(monkeypatch):
    _reset_app()
    calls = {}

    def fake_run(app, host, port, log_level):
        calls["host"] = host
        calls["port"] = port
    monkeypatch.setattr("uvicorn.run", fake_run)
    mcp_server.main(["--http", "--port", "8765"])
    assert calls == {"host": "127.0.0.1", "port": 8765}


def test_legacy_transport_http_not_required_to_have_token(monkeypatch):
    """--transport http is the pre-existing plain server.run() path (no token
    gate), kept for compatibility."""
    calls = {}

    def fake_run(transport, **kwargs):
        calls["transport"] = transport
    monkeypatch.setattr(mcp_server.server, "run", fake_run)
    mcp_server.main(["--transport", "http"])
    assert calls["transport"] == "streamable-http"


# --------------------------------------------------------------------------- #
# Real `--http` subprocess boot over TCP
# --------------------------------------------------------------------------- #

def _free_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


def test_http_mode_boots_real_server_over_tcp():
    token = "boot-secret"
    port = _free_port()
    env = os.environ.copy()
    env["MCP_TOKEN"] = token
    env["OPENROUTER_API_KEY"] = ""  # keep the child out of AI mode
    proc = subprocess.Popen(
        [sys.executable, str(SERVER), "--http", "--port", str(port)],
        cwd=str(BACKEND), env=env,
        stdout=subprocess.PIPE, stderr=subprocess.PIPE,
    )
    try:
        base = f"http://127.0.0.1:{port}/mcp"
        # Poll until the server answers (auth guard runs before anything else).
        deadline = time.time() + 15
        unauth_code = None
        while time.time() < deadline:
            if proc.poll() is not None:
                err = proc.stderr.read().decode() if proc.stderr else ""
                pytest.fail(f"server exited early: {err}")
            try:
                with httpx.Client(timeout=2.0) as c:
                    unauth_code = c.post(base, content=INIT, headers=JSON_HEAD).status_code
                    break
            except httpx.HTTPError:
                time.sleep(0.2)
        assert unauth_code == 401, f"expected 401 unauthenticated, got {unauth_code}"
        with httpx.Client(timeout=5.0) as c:
            ok = c.post(base, content=INIT,
                        headers={**JSON_HEAD, "Authorization": f"Bearer {token}"})
            assert ok.status_code == 200
            wrong = c.post(base, content=INIT,
                           headers={**JSON_HEAD, "Authorization": "Bearer nope"})
            assert wrong.status_code == 401
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=5)
        except subprocess.TimeoutExpired:
            proc.kill()


# --------------------------------------------------------------------------- #
# Unit branches of the HTTP guard (edge cases the end-to-end probes miss)
# --------------------------------------------------------------------------- #

def test_env_int_branches():
    assert mcp_server._env_int("MISSING_VAR_XYZ", 7) == 7          # unset
    os.environ["MCP_RATE_LIMIT"] = "abc"
    assert mcp_server._env_int("MCP_RATE_LIMIT", 30) == 30         # invalid
    os.environ["MCP_RATE_LIMIT"] = "5"
    assert mcp_server._env_int("MCP_RATE_LIMIT", 30) == 5          # valid


def test_bearer_token_branches():
    assert mcp_server._bearer_token(b"") is None                    # empty
    assert mcp_server._bearer_token(b"Basic abc") is None           # not bearer
    assert mcp_server._bearer_token(b"Bearer") is None              # no rest
    assert mcp_server._bearer_token(b"Bearer   ") is None           # blank token
    assert mcp_server._bearer_token(b"bearer tok") == "tok"         # case-insensitive
    assert mcp_server._bearer_token(b"Bearer   tok  ") == "tok"     # trimmed


def test_content_length_branches():
    fn = mcp_server._HTTPGuard._content_length
    assert fn({b"content-length": b"123"}) == 123
    assert fn({}) is None                                          # header absent
    assert fn({b"content-length": b"abc"}) is None                 # not an int


def test_read_tools_success_paths():
    assert mcp_server.get_exhibit("solar-skin")["id"] == "solar-skin"
    ids = {r["id"] for r in mcp_server.list_rooms()}
    assert "energy" in ids