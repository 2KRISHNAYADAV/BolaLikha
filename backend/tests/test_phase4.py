"""Phase 4 unit tests: Bulbul TTS client, /speak route, free-look deadline & letter."""

import base64
from datetime import date
import json
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient
import httpx
import pytest

from app.core.config import REPO_ROOT, Settings, get_settings
from app.core.db import SessionStore
from app.core.freelook import build_free_look_letter
from app.main import FRONTEND_DIST, app
from app.models.schemas import Claim, Evidence, LetterRequest, TranscriptResult, VerdictItem
from app.sarvam.bulbul import BulbulTTSClient
from app.sarvam.http import SarvamAPIError, SarvamHTTPClient


def test_bulbul_client_posts_v4_flash_and_decodes_mp3() -> None:
    fake_mp3 = b"\xff\xf3\xc0\xc4fake_mp3"
    captured: dict = {}

    def handler(request: httpx.Request) -> httpx.Response:
        assert request.url.path == "/text-to-speech"
        nonlocal captured
        captured = json.loads(request.content.decode("utf-8"))
        return httpx.Response(
            200,
            json={
                "request_id": "tts_1",
                "audios": [base64.b64encode(fake_mp3).decode("ascii")],
            },
        )

    with SarvamHTTPClient(api_key="sk_dummy", transport=httpx.MockTransport(handler)) as http:
        data, mime = BulbulTTSClient(http).synthesize("नमस्ते", language_code="hi-IN")

    assert captured["model"] == "bulbul:v4-flash"
    assert captured["speaker"] == "simran_hi_conversation"
    assert captured["language_code"] == "hi-IN"
    assert captured["output_audio_codec"] == "mp3"
    assert data == fake_mp3
    assert mime == "audio/mpeg"


def test_free_look_letter_within_and_past_window_and_safety() -> None:
    verdict = VerdictItem(
        claim_id="c1",
        claim_text_original="Guaranteed 12% milega",
        claim_text_english="Guaranteed 12% annual return",
        claim_type="returns",
        source="recording",
        verdict="contradicted",
        reason="Page 2 says returns are non-guaranteed.",
        evidence=Evidence(quote="Returns are NOT guaranteed.", page_num=2, verified_in_document=True),
    )

    within = build_free_look_letter(
        LetterRequest(
            policy_type="life",
            document_received_date="2026-12-10",
            policyholder_name="Ramesh Kumar",
            policy_number="SP-DEMO-000123",
            insurer_name="Bharat Demo Life Assurance",
        ),
        verdicts=[verdict],
        today=date(2026, 12, 26),
    )
    assert within.free_look_deadline == "2027-01-09"
    assert within.days_remaining == 14
    assert within.within_window is True
    assert "Page 2" in within.letter_text
    assert "not legal or financial advice" in within.letter_text.lower()
    # Safety invariants
    assert "fraud" not in within.letter_text.lower()
    assert "rbi 2027" not in within.letter_text.lower()

    past = build_free_look_letter(
        LetterRequest(policy_type="health", document_received_date="2026-11-01"),
        verdicts=[],
        today=date(2026, 12, 26),
    )
    assert past.free_look_deadline == "2026-12-01"
    assert past.within_window is False
    assert past.days_remaining == -25
    assert "appears to have passed" in past.letter_text


def test_phase4_speak_and_letter_routes(tmp_path: Path) -> None:
    test_settings = Settings(
        _env_file=None,
        sarvam_api_key="sk_dummy_unit_test",
        data_dir=tmp_path / "data",
        app_env="test",
    )
    app.dependency_overrides[get_settings] = lambda: test_settings
    client = TestClient(app)

    try:
        sid = client.post("/api/sessions", json={"language": "hi"}).json()["id"]

        # /speak returns real audio/mpeg bytes (mocked only inside unit test)
        with patch(
            "app.sarvam.bulbul.BulbulTTSClient.synthesize",
            return_value=(b"\xff\xf3bytes", "audio/mpeg"),
        ):
            r_spk = client.post(
                f"/api/sessions/{sid}/speak",
                json={"text": "क्या यह लिखा है?", "language_code": "hi-IN"},
            )
        assert r_spk.status_code == 200
        assert r_spk.headers["content-type"] == "audio/mpeg"
        assert r_spk.content == b"\xff\xf3bytes"

        # /letter computes deadline and returns draft
        r_let = client.post(
            f"/api/sessions/{sid}/letter",
            json={"policy_type": "life", "document_received_date": "2026-12-15"},
        )
        assert r_let.status_code == 200
        assert r_let.json()["free_look_deadline"] == "2027-01-14"

        # Invalid date returns crisp 400
        r_bad = client.post(
            f"/api/sessions/{sid}/letter",
            json={"policy_type": "life", "document_received_date": "15/12/2026"},
        )
        assert r_bad.status_code == 400

        # Editing a claim refreshes numbers instead of keeping stale values
        r_edit = client.put(
            f"/api/sessions/{sid}/claims",
            json={
                "claims": [
                    {
                        "id": "c_edit",
                        "text_original": "Guaranteed 8% return",
                        "text_english": "Guaranteed 8% return",
                        "type": "returns",
                        "numbers": ["12%"],
                        "source": "memory",
                    }
                ]
            },
        )
        assert r_edit.status_code == 200
        assert r_edit.json()["claims"][0]["numbers"] == ["8%"]

        # Relative DATA_DIR resolves against repo root, not cwd
        rel = Settings(_env_file=None, sarvam_api_key="sk_x", data_dir=Path("data"))
        assert rel.data_dir.is_absolute()
        assert rel.data_dir.name == "data"

        # Ensure FRONTEND_DIST points at repo_root/frontend/dist (not parent dir!)
        assert FRONTEND_DIST == REPO_ROOT / "frontend" / "dist"
        if FRONTEND_DIST.exists():
            r_root = client.get("/")
            assert r_root.status_code == 200
            assert "BolaLikha" in r_root.text

        # Audio > 30s automatically falls back from sync 400 to Batch API
        too_long_err = SarvamAPIError(
            "Audio duration exceeds 30 seconds",
            status_code=400,
            endpoint="/speech-to-text",
            detail='{"error":{"message":"Audio duration exceeds the maximum limit of 30 seconds. Please use the batch API for longer audio files."}}',
        )
        batch_tr = TranscriptResult(transcript="Guaranteed 12% return.", used_batch=True)
        batch_claim = Claim(
            id="c_b1",
            text_original="Guaranteed 12% return.",
            text_english="Guaranteed 12% return.",
            type="returns",
            numbers=["12%"],
            source="recording",
        )
        with (
            patch("app.sarvam.saaras.SaarasClient.transcribe_sync", side_effect=too_long_err),
            patch("app.sarvam.saaras.SaarasClient.transcribe_batch", return_value=batch_tr) as mock_batch,
            patch("app.sarvam.chat.SarvamChatClient.extract_claims", return_value=[batch_claim]),
        ):
            r_long = client.post(
                f"/api/sessions/{sid}/audio",
                data={"source": "recording", "permission_confirmed": "true", "use_batch": "false"},
                files={"file": ("long.mp3", b"ID3fakelongmp3", "audio/mpeg")},
            )
        assert r_long.status_code == 200
        assert mock_batch.called is True
        assert r_long.json()["claims"][0]["id"] == "c_b1"

        # Ensure readiness /api/health reports db_ok and never exposes the API key
        r_health = client.get("/api/health")
        assert r_health.status_code == 200
        h_data = r_health.json()
        assert h_data["status"] == "ok"
        assert h_data["db_ok"] is True
        assert h_data["sarvam_key_configured"] is True
        assert "sk_dummy_unit_test" not in r_health.text

        # Ensure DB cleanup works cleanly
        store = SessionStore(test_settings.db_path, test_settings.uploads_dir)
        assert store.delete_session(sid) is True
    finally:
        app.dependency_overrides.clear()
