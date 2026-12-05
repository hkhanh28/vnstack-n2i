"""Every 4xx body is {"error": ...}, including the framework's own errors."""
import pytest
from fastapi.testclient import TestClient
from mcp.server.mcpserver.exceptions import ToolError

import mcp_server
from main import CuratorRequest, app

client = TestClient(app)


def test_unknown_route_uses_the_error_contract():
    r = client.get("/nope", headers={"user-agent": "python-requests"})
    assert r.status_code == 404
    assert r.json() == {"error": "Not Found"}


def test_wrong_method_uses_the_error_contract_and_keeps_allow():
    r = client.post("/timeline")
    assert r.status_code == 405
    assert r.json() == {"error": "Method Not Allowed"}
    assert "GET" in r.headers["allow"]


def test_unreadable_body_uses_the_error_contract():
    r = client.post("/curator/ask", content=b'{"question":"\xff"}',
                    headers={"content-type": "application/json"})
    assert r.status_code == 400
    assert set(r.json()) == {"error"}


def test_terminal_client_gets_a_text_404_with_a_way_back():
    r = client.get("/nope%1B%5B31m", headers={"user-agent": "curl/8.5"})
    assert r.status_code == 404
    assert r.headers["content-type"].startswith("text/plain")
    assert "/salles" in r.text
    assert "\x1b" not in r.text


def test_terminal_client_keeps_json_for_api_errors():
    r = client.get("/exhibits/nope", headers={"user-agent": "curl/8.5"})
    assert r.status_code == 404
    assert r.json() == {"error": "exhibit not found"}


@pytest.mark.parametrize("answer", ["yes", 1, "true"])
def test_quiz_answer_must_be_a_real_boolean(answer):
    r = client.post("/quiz/answer", json={"id": "q1", "answer": answer})
    assert r.status_code == 422
    assert r.json() == {"error": "invalid request"}


def test_curator_still_reads_the_register_key():
    req = CuratorRequest.model_validate({"question": "bonjour", "register": "kids"})
    assert req.register_ == "kids"


def test_mcp_get_exhibit_error_does_not_echo_control_characters():
    with pytest.raises(ToolError) as err:
        mcp_server.get_exhibit("\x1b[31m")
    assert "\x1b" not in str(err.value)
    assert "\\x1b" in str(err.value)


@pytest.mark.parametrize("path", ["/health", "/"])
def test_head_answers_for_uptime_probes(path):
    r = client.head(path)
    assert r.status_code == 200
    assert r.content == b""


def test_cors_preflight_only_offers_the_methods_the_api_uses():
    r = client.options("/curator/ask", headers={
        "Origin": "http://localhost:5173", "Access-Control-Request-Method": "POST"})
    assert r.status_code == 200
    allowed = {m.strip() for m in r.headers["access-control-allow-methods"].split(",")}
    assert allowed == {"GET", "POST"}
