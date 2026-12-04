"""Real MCP stdio round-trips through the official mcp Python SDK client.

Every test spawns backend/mcp_server.py as a real subprocess and drives it
through the official `mcp.client.stdio.stdio_client` / `ClientSession` — NOT
direct function calls. ask_curator is exercised in degraded mode with no API
key configured (zero AI capability), so no network call can happen: the child
environment pins OPENROUTER_API_KEY to an empty string, which also prevents
backend/.env from leaking a real key into the subprocess (python-dotenv never
overrides an already-set variable).
"""
import asyncio
import json
import os
import sys
from pathlib import Path
from typing import Any

from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client

BACKEND = Path(__file__).resolve().parent.parent
SERVER = BACKEND / "mcp_server.py"


def _child_env() -> dict:
    env = os.environ.copy()
    # Pin the key to empty so load_dotenv() cannot inject the real value and
    # the AI capability of the child is exactly zero -> degraded, no network.
    env["OPENROUTER_API_KEY"] = ""
    return env


def _value(result):
    """Parse a CallToolResult into the tool's return value.

    The server returns JSON-serializable values; the SDK may put them in the
    `content` text list or (for wrapped values) in `structured_content`.
    """
    if result.is_error:
        msg = result.content[0].text if result.content else "<no message>"
        raise AssertionError(f"tool returned an error: {msg}")
    data = result.structured_content
    # List-returning tools put the whole list under structured_content["result"]
    # (while content holds one entry per element).
    if isinstance(data, dict) and set(data) <= {"result", "meta"}:
        return data.get("result", data)
    if result.content:
        return json.loads(result.content[0].text)
    return data


async def _session_calls(calls, *, timeout=30) -> list[Any]:
    """Open one real stdio session, initialize, run `calls`, return results."""
    params = StdioServerParameters(
        command=sys.executable,
        args=[str(SERVER)],
        cwd=str(BACKEND),
        env=_child_env(),
    )
    async with stdio_client(params) as (read, write):
        async with ClientSession(read, write) as session:
            await session.initialize()
            out = []
            for name, args in calls:
                result = await session.call_tool(name, args,
                                                  read_timeout_seconds=timeout)
                out.append(_value(result))
            return out


# --------------------------------------------------------------------------- #
# Each of the six tools through a real client round-trip
# --------------------------------------------------------------------------- #

def test_roundtrip_search_exhibits():
    got = asyncio.run(_session_calls([
        ("search_exhibits", {"query": "solar"}),
        ("search_exhibits", {"query": "solar", "room": "energy"}),
    ]))
    by_query, by_room = got
    assert isinstance(by_query, list) and by_query
    assert all("id" in e and "name" in e for e in by_query)
    assert by_room and all(e["room"] == "energy" for e in by_room)


def test_roundtrip_get_exhibit():
    (ex,) = asyncio.run(_session_calls([
        ("get_exhibit", {"exhibit_id": "solar-skin"}),
    ]))
    assert ex["id"] == "solar-skin"
    assert {"name", "year", "room", "summary", "story", "inventor"} <= set(ex)


def test_roundtrip_list_rooms():
    (rooms,) = asyncio.run(_session_calls([("list_rooms", {})]))
    assert {r["id"] for r in rooms} == {
        "energy", "health", "space", "society", "nature", "culture",
    }
    assert all("exhibit_count" in r and "name" in r for r in rooms)


def test_roundtrip_collection_action_changes_state():
    """add_to_collection ACTS: its effect is visible to get_collection."""
    saved, collection = asyncio.run(_session_calls([
        ("add_to_collection", {"session_id": "rt-visitor", "exhibit_id": "solar-skin"}),
        ("get_collection", {"session_id": "rt-visitor"}),
    ]))
    assert saved == {"saved": True, "count": 1}
    assert "solar-skin" in collection["exhibit_ids"]
    assert collection["tokens"] == 0


def test_roundtrip_ask_curator_degraded_no_network():
    """Zero AI capability (no key) -> degraded answer, no network involved."""
    (got,) = asyncio.run(_session_calls([
        ("ask_curator", {"question": "Parlez-moi des objets sur l'énergie"}),
    ]))
    assert got["degraded"] is True
    assert got["confidence"] in ("low", "medium")
    assert isinstance(got["answer"], str) and got["answer"].strip()
    assert isinstance(got["exhibit_ids"], list)


def test_roundtrip_server_survives_a_tool_error():
    """A validation error is a tool error (is_error), and the server keeps
    answering a following tool call (it did not die)."""
    async def run():
        params = StdioServerParameters(
            command=sys.executable, args=[str(SERVER)], cwd=str(BACKEND),
            env=_child_env(),
        )
        async with stdio_client(params) as (read, write):
            async with ClientSession(read, write) as session:
                await session.initialize()
                bad = await session.call_tool(
                    "add_to_collection",
                    {"session_id": "bad session!", "exhibit_id": "solar-skin"},
                )
                assert bad.is_error is True
                # _value surfaces tool errors as AssertionError (real round-trip).
                import pytest
                with pytest.raises(AssertionError, match="session_id"):
                    _value(bad)
                rooms = await session.call_tool("list_rooms", {})
                assert rooms.is_error is False
                return len(_value(rooms))
    assert asyncio.run(run()) == 6


def test_value_parser_raw_structured_fallback():
    """_value returns raw structured_content when it is neither a wrapped
    result nor present in `content`."""
    class Fake:
        is_error = False
        content = []
        structured_content = {"exhibit_ids": []}
    assert _value(Fake()) == {"exhibit_ids": []}


def test_roundtrip_surface_lists_all_six_tools():
    async def run():
        params = StdioServerParameters(
            command=sys.executable, args=[str(SERVER)], cwd=str(BACKEND),
            env=_child_env(),
        )
        async with stdio_client(params) as (read, write):
            async with ClientSession(read, write) as session:
                await session.initialize()
                tools = await session.list_tools()
                return sorted(t.name for t in tools.tools)
    names = asyncio.run(run())
    assert names == [
        "add_to_collection", "ask_curator", "get_collection",
        "get_exhibit", "list_rooms", "search_exhibits",
    ]