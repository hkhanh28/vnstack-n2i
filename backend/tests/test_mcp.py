"""Step-1 MCP tools must mirror the REST API read routes (API.md)."""
import asyncio

from fastapi.testclient import TestClient

import store
from main import app
from mcp_server import server

client = TestClient(app)


def test_mcp_search_exhibits_matches_rest():
    rest = client.get("/exhibits", params={"query": "quantum"}).json()
    mcp = store.search_exhibits(query="quantum")
    assert [e["id"] for e in mcp] == [e["id"] for e in rest]


def test_mcp_search_with_room():
    mcp = store.search_exhibits(room="energy")
    assert all(e["room"] == "energy" for e in mcp)
    assert {e["id"] for e in mcp} == {
        "solar-skin", "fusion-pebble", "tidal-lattice",
        "four-du-soir", "lampe-a-manivelle", "batterie-du-quartier",
    }


def test_mcp_get_exhibit_full_detail():
    ex = store.get_exhibit("solar-skin")
    assert ex is not None
    assert set(ex) == {"id", "name", "year", "room", "summary",
                       "image", "story", "inventor", "impact"}
    assert store.get_exhibit("missing") is None


def test_mcp_list_rooms():
    rooms = store.list_rooms()
    ids = {r["id"] for r in rooms}
    assert ids == {"energy", "health", "space", "society", "nature", "culture"}
    assert all("exhibit_count" in r for r in rooms)


def test_mcp_registers_only_read_tools():
    names = sorted(t.name for t in asyncio.run(server.list_tools()))
    assert names == ["get_exhibit", "list_rooms", "search_exhibits"]
