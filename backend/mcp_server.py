"""MCP server exposing the museum as tools (defi "IA qu'a demander").

Step 1 scope: the read tools (search_exhibits, get_exhibit, list_rooms) are
live. add_to_collection and ask_curator are defined in API.md but are being
built in later steps, so they are NOT registered yet — this mirrors the REST
API, where /curator/ask and /collection currently return 501.

Run:  cd backend && python mcp_server.py            (stdio transport)
      python mcp_server.py --transport sse --port 8765
"""
from __future__ import annotations

import argparse
from typing import Any, Optional

from mcp.server.mcpserver import MCPServer

import store

server = MCPServer("museum-of-the-future")


@server.tool()
def search_exhibits(query: Optional[str] = None, room: Optional[str] = None) -> list[dict[str, Any]]:
    """Search museum exhibits. query matches name, summary, story and inventor;
    room filters to a single room id (see list_rooms)."""
    return store.search_exhibits(query=query, room=room)


@server.tool()
def get_exhibit(exhibit_id: str) -> dict[str, Any]:
    """Get full details (story, inventor, impact) of one exhibit by id."""
    ex = store.get_exhibit(exhibit_id)
    if ex is None:
        raise ValueError(f"exhibit not found: {exhibit_id}")
    return ex


@server.tool()
def list_rooms() -> list[dict[str, Any]]:
    """List all museum rooms with their exhibit counts."""
    return store.list_rooms()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Museum of the Future MCP server")
    parser.add_argument("--transport", choices=["stdio", "sse"], default="stdio")
    parser.add_argument("--port", type=int, default=8765)
    args = parser.parse_args()

    if args.transport == "sse":
        server.run(transport="sse", host="127.0.0.1", port=args.port)
    else:
        server.run(transport="stdio")