"""Unit tests for Sarvam Dictate v1 client and /api/sessions/{id}/dictate."""

import json
from pathlib import Path

from fastapi.testclient import TestClient
import httpx
import pytest

from app.api import routes
from app.core.config import Settings
from app.core.db import SessionStore
from app.main import app
from app.sarvam.dictate import SarvamDictateClient
from app.sarvam.http import SarvamAPIError, SarvamHTTPClient


def test_dictate_client_sends_v1_model_and_object_vocabulary(tmp_path: Path) -> None:
    audio = tmp_path / "clip.mp3"
    audio.write_bytes(b"ID3fake")
    seen: dict = {}

    def handler(request: httpx.Request) -> httpx.Response:
        seen["url"] = str(request.url)
        raw = request.content.decode("utf-8", errors="ignore")
        seen["raw"] = raw
        return httpx.Response(
            200,
            json={
                "request_id": "req_d_1",
                "model": "dictate-v1-2026-11-11",
                "language_code": "hi-IN",
                "text": "Suraksha Plus में lock-in 1 साल बताया गया।",
                "transcript": "सुरक्षा प्लस में लॉक-इन एक साल बताया गया।",
                "corrections": [
                    {"heard": "सुरक्षा प्लस", "wrote": "Suraksha Plus", "source": "vocabulary"},
                    {"heard": "लॉक-इन", "wrote": "lock-in", "source": "vocabulary"},
                ],
            },
        )

    http = SarvamHTTPClient(api_key="test_key", transport=httpx.MockTransport(handler), max_retries=0)
    client = SarvamDictateClient(http)
    result = client.dictate(audio, vocabulary=["Suraksha Plus", "lock-in"])
    http.close()

    assert seen["url"] == "https://api.sarvam.ai/v2/dictate"
    assert "dictate-v1" in seen["raw"]
    assert json.dumps([{"word": "Suraksha Plus"}, {"word": "lock-in"}]) in seen["raw"]
    assert result["text"] == "Suraksha Plus में lock-in 1 साल बताया गया।"
    assert len(result["corrections"]) == 2
    assert result["corrections"][0]["wrote"] == "Suraksha Plus"


def test_dictate_client_raises_on_missing_text(tmp_path: Path) -> None:
    audio = tmp_path / "clip.wav"
    audio.write_bytes(b"RIFFfake")
    http = SarvamHTTPClient(
        api_key="k",
        transport=httpx.MockTransport(lambda _r: httpx.Response(200, json={"request_id": "x"})),
        max_retries=0,
    )
    client = SarvamDictateClient(http)
    with pytest.raises(SarvamAPIError):
        client.dictate(audio)
    http.close()


def test_dictate_route_masks_pii_and_deletes_temp_clip(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    store = SessionStore(tmp_path / "test.db", tmp_path / "uploads")
    session = store.create_session(language="hi")

    def fake_dictate(self, audio_path: Path, **_kwargs):
        assert audio_path.exists()
        return {
            "text": "Call 9876543210 about Suraksha Plus 12% return.",
            "transcript": "call 9876543210 about suraksha plus 12 percent",
            "language_code": "hi-IN",
            "model": "dictate-v1-2026-11-11",
            "corrections": [{"heard": "suraksha plus", "wrote": "Suraksha Plus", "source": "vocabulary"}],
        }

    monkeypatch.setattr(SarvamDictateClient, "dictate", fake_dictate)
    app.dependency_overrides[routes.get_store] = lambda: store
    app.dependency_overrides[routes.get_settings] = lambda: Settings(sarvam_api_key="dummy_key")
    try:
        client = TestClient(app)
        bad = client.post(
            f"/api/sessions/{session['id']}/dictate",
            files={"file": ("note.txt", b"hello", "text/plain")},
        )
        assert bad.status_code == 400

        ok = client.post(
            f"/api/sessions/{session['id']}/dictate",
            files={"file": ("note.webm", b"fakeaudio", "audio/webm")},
        )
        assert ok.status_code == 200
        body = ok.json()
        assert "9876543210" not in body["text"]
        assert "[PHONE]" in body["text"]
        assert "12%" in body["text"]
        # Temp audio file must be wiped immediately after dictation.
        remaining = list((tmp_path / "uploads" / session["id"]).glob("dictate_*"))
        assert remaining == []
    finally:
        app.dependency_overrides.clear()


def test_head_endpoints_security_headers_and_dictate_10mb_limit(tmp_path: Path) -> None:
    store = SessionStore(tmp_path / "test.db", tmp_path / "uploads")
    session = store.create_session(language="en")
    app.dependency_overrides[routes.get_store] = lambda: store
    app.dependency_overrides[routes.get_settings] = lambda: Settings(sarvam_api_key="dummy_key")
    try:
        client = TestClient(app)
        h_health = client.head("/api/health")
        assert h_health.status_code == 200
        assert h_health.headers.get("x-content-type-options") == "nosniff"
        assert h_health.headers.get("referrer-policy") == "strict-origin-when-cross-origin"

        h_sample = client.head("/api/sample/suraksha-plus.pdf")
        assert h_sample.status_code == 200
        assert h_sample.headers.get("content-type") == "application/pdf"

        big = client.post(
            f"/api/sessions/{session['id']}/dictate",
            files={"file": ("long.webm", b"0" * 10_000_001, "audio/webm")},
        )
        assert big.status_code == 413
    finally:
        app.dependency_overrides.clear()
