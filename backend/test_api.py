import pytest
from fastapi.testclient import TestClient
from unittest.mock import patch, AsyncMock
from main import app
from orchestrator import _strip_markdown_code_block

client = TestClient(app)


# ── Unit tests: _strip_markdown_code_block ──────────────────

def test_strip_plain_json():
    raw = '{"score": 7}'
    assert _strip_markdown_code_block(raw) == '{"score": 7}'

def test_strip_markdown_json_block():
    raw = '```json\n{"score": 7}\n```'
    result = _strip_markdown_code_block(raw)
    assert result == '{"score": 7}'

def test_strip_markdown_block_no_language():
    raw = '```\n{"score": 7}\n```'
    result = _strip_markdown_code_block(raw)
    assert result == '{"score": 7}'

def test_strip_whitespace():
    raw = '   {"score": 7}   '
    assert _strip_markdown_code_block(raw) == '{"score": 7}'

def test_strip_empty_string():
    assert _strip_markdown_code_block('') == ''


# ── Integration tests: REST endpoints ───────────────────────

def test_health():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}

def test_debate_start_returns_session_id():
    response = client.post("/debate/start", json={
        "topic": "AI will replace humans",
        "num_rounds": 1
    })
    assert response.status_code == 200
    data = response.json()
    assert "session_id" in data
    assert data["topic"] == "AI will replace humans"
    assert data["num_rounds"] == 1

def test_debate_start_session_id_is_uuid():
    import uuid
    response = client.post("/debate/start", json={
        "topic": "Test topic",
        "num_rounds": 2
    })
    data = response.json()
    uuid.UUID(data["session_id"])  # raises if invalid

def test_debate_start_missing_topic():
    response = client.post("/debate/start", json={"num_rounds": 1})
    assert response.status_code == 422

def test_debate_start_missing_num_rounds():
    response = client.post("/debate/start", json={"topic": "Test"})
    assert response.status_code == 422

def test_debate_start_multiple_sessions_unique():
    r1 = client.post("/debate/start", json={"topic": "Test", "num_rounds": 1})
    r2 = client.post("/debate/start", json={"topic": "Test", "num_rounds": 1})
    assert r1.json()["session_id"] != r2.json()["session_id"]

def test_suggest_topics_returns_fallback_on_error():
    with patch("llm_clients.get_groq_response", new_callable=AsyncMock) as mock:
        mock.return_value = "invalid json"
        response = client.get("/suggest-topics")
        assert response.status_code == 200
        data = response.json()
        assert "topics" in data
        assert len(data["topics"]) == 3

def test_suggest_topics_structure():
    with patch("llm_clients.get_groq_response", new_callable=AsyncMock) as mock:
        mock.return_value = '{"topics": ["Topic A", "Topic B", "Topic C"]}'
        response = client.get("/suggest-topics")
        assert response.status_code == 200
        data = response.json()
        assert "topics" in data
        assert len(data["topics"]) == 3
        assert all(isinstance(t, str) for t in data["topics"])
