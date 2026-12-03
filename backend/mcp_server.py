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
  python mcp_server.py                      # stdio (Claude Desktop / Cursor)
  python mcp_server.py --transport http     # streamable HTTP on 127.0.0.1:8001
"""
from __future__ import annotations

import argparse
from typing import Any, Optional

from mcp.server.mcpserver import MCPServer
from mcp.server.mcpserver.exceptions import ToolError

import ai_client
import store

server = MCPServer("museum-of-the-future")


@server.tool()
def search_exhibits(query: Optional[str] = None, room: Optional[str] = None) -> list[dict[str, Any]]:
    """Search museum exhibits. query matches name, summary, story and inventor;
    room filters to a single room id (see list_rooms)."""
    if query is not None and (not isinstance(query, str) or len(query) > 200):
        raise ToolError("query must be a string of at most 200 characters")
    if room is not None and (not isinstance(room, str) or room not in store.ROOMS):
        raise ToolError(f"unknown room: {room}")
    return store.search_exhibits(query=query, room=room)


@server.tool()
def get_exhibit(exhibit_id: str) -> dict[str, Any]:
    """Get full details (story, inventor, impact) of one exhibit by id."""
    if not isinstance(exhibit_id, str) or not exhibit_id.strip():
        raise ToolError("exhibit_id must be a non-empty string")
    ex = store.get_exhibit(exhibit_id)
    if ex is None:
        raise ToolError(f"exhibit not found: {exhibit_id}")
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
        raise ToolError(str(exc))
    return {"saved": True, "count": count}


@server.tool()
def get_collection(session_id: str) -> dict[str, Any]:
    """Read a visitor session's collection: {exhibit_ids, tokens}."""
    try:
        return store.get_collection(session_id)
    except ValueError as exc:
        raise ToolError(str(exc))


@server.tool()
async def ask_curator(question: str) -> dict[str, Any]:
    """Ask the museum guide. Same logic as POST /curator/ask (AI with
    degraded keyword fallback; daily cap and rate limit included)."""
    if not isinstance(question, str) or not question.strip() or len(question) > 500:
        raise ToolError("question must be a string of 1 to 500 characters")
    return await ai_client.curator_answer(question, client_ip="mcp")


def main(argv: list[str] | None = None) -> None:
    parser = argparse.ArgumentParser(description="Museum of the Future MCP server")
    parser.add_argument(
        "--transport",
        choices=["stdio", "http"],
        default="stdio",
        help="stdio (default, for desktop clients) or http (streamable HTTP)",
    )
    parser.add_argument("--port", type=int, default=8001,
                        help="HTTP port (only used with --transport http)")
    parser.add_argument("--host", default="127.0.0.1",
                        help="HTTP bind address (only used with --transport http)")
    args = parser.parse_args(argv)

    if args.transport == "http":
        server.run(transport="streamable-http", host=args.host, port=args.port)
    else:
        server.run(transport="stdio")


if __name__ == "__main__":
    main()
