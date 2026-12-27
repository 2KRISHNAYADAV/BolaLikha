"""Unit tests for Sarvam Translate client and /api/sessions/{id}/translate."""

import json
from pathlib import Path

from fastapi.testclient import TestClient
import httpx
import pytest

from app.api import routes
from app.core.config import Settings
from app.core.db import SessionStore
from app.main import app
from app.sarvam.http import SarvamAPIError, SarvamHTTPClient
from app.sarvam.translate import SarvamTranslateClient


def test_translate_client_sends_sarvam_translate_payload() -> None:
    seen: dict = {}

    def handler(request: httpx.Request) -> httpx.Response:
        seen["url"] = str(request.url)
        seen["body"] = json.loads(request.content.decode("utf-8"))
        return httpx.Response(
            200,
            json={
                "request_id": "req_tr_1",
                "translated_text": "रिटर्न की गारंटी नहीं है।",
                "source_language_code": "en-IN",
            },
        )

    http = SarvamHTTPClient(
        api_key="test_key",
        transport=httpx.MockTransport(handler),
        max_retries=0,
    )
    client = SarvamTranslateClient(http)
    translated, src = client.translate(
        "Returns are NOT guaranteed.",
        target_language_code="hi-IN",
        source_language_code="en-IN",
    )
    http.close()

    assert seen["url"] == "https://api.sarvam.ai/translate"
    assert seen["body"] == {
        "input": "Returns are NOT guaranteed.",
        "source_language_code": "en-IN",
        "target_language_code": "hi-IN",
        "model": "sarvam-translate:v1",
        "numerals_format": "international",
    }
    assert translated == "रिटर्न की गारंटी नहीं है।"
    assert src == "en-IN"


def test_translate_client_guards_and_same_language_short_circuit() -> None:
    calls = 0

    def handler(_request: httpx.Request) -> httpx.Response:
        nonlocal calls
        calls += 1
        return httpx.Response(200, json={"translated_text": "ok", "source_language_code": "en-IN"})

    http = SarvamHTTPClient(api_key="k", transport=httpx.MockTransport(handler), max_retries=0)
    client = SarvamTranslateClient(http)

    assert client.translate("Hello", target_language_code="en-IN", source_language_code="en-IN") == ("Hello", "en-IN")
    assert calls == 0

    with pytest.raises(ValueError):
        client.translate("   ", target_language_code="hi-IN")
    with pytest.raises(ValueError):
        client.translate("a" * 2001, target_language_code="hi-IN")
    http.close()


def test_translate_client_raises_on_missing_translated_text() -> None:
    http = SarvamHTTPClient(
        api_key="k",
        transport=httpx.MockTransport(lambda _r: httpx.Response(200, json={"request_id": "x"})),
        max_retries=0,
    )
    client = SarvamTranslateClient(http)
    with pytest.raises(SarvamAPIError):
        client.translate("Test line", target_language_code="ta-IN")
    http.close()


def test_translate_route_masks_pii_and_validates_language(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    store = SessionStore(tmp_path / "test.db", tmp_path / "uploads")
    session = store.create_session(language="ta")
    captured: dict = {}

    def fake_translate(self, text: str, *, target_language_code: str, source_language_code: str = "en-IN", numerals_format: str = "international"):
        captured["text"] = text
        captured["target"] = target_language_code
        captured["source"] = source_language_code
        return "பணம் திருப்பி அளிக்கப்படாது.", source_language_code

    monkeypatch.setattr(SarvamTranslateClient, "translate", fake_translate)
    app.dependency_overrides[routes.get_store] = lambda: store
    app.dependency_overrides[routes.get_settings] = lambda: Settings(sarvam_api_key="dummy_key")
    try:
        client = TestClient(app)

        bad = client.post(
            f"/api/sessions/{session['id']}/translate",
            json={"text": "Hello", "target_language_code": "xx-IN", "source_language_code": "en-IN"},
        )
        assert bad.status_code == 400

        ok = client.post(
            f"/api/sessions/{session['id']}/translate",
            json={
                "text": "Call 9876543210 or email a@b.com about Rs. 50,000.",
                "target_language_code": "ta-IN",
                "source_language_code": "en-IN",
            },
        )
        assert ok.status_code == 200
        body = ok.json()
        assert body["model"] == "sarvam-translate:v1"
        assert body["target_language_code"] == "ta-IN"
        assert "9876543210" not in captured["text"]
        assert "a@b.com" not in captured["text"]
        assert "[PHONE]" in captured["text"]
        assert "[EMAIL]" in captured["text"]
        assert "Rs. 50,000" in captured["text"]
    finally:
        app.dependency_overrides.clear()
