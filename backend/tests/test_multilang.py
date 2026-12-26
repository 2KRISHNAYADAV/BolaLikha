"""Tests for 11 Indian languages registry, API, and region-specific Bulbul voices."""

from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient

from app.core.config import Settings, get_settings
from app.core.languages import SUPPORTED_LANGUAGES, get_language_by_bcp47
from app.main import app


def test_supported_languages_cover_north_south_east_west_and_english() -> None:
    codes = {l.code for l in SUPPORTED_LANGUAGES}
    assert codes == {"hi", "en", "ta", "te", "kn", "ml", "bn", "od", "mr", "gu", "pa"}
    regions = {l.region for l in SUPPORTED_LANGUAGES}
    assert regions == {"popular", "south", "east", "west_north"}
    assert get_language_by_bcp47("ta-IN").tts_speaker == "ratan"
    assert get_language_by_bcp47("bn-IN").tts_speaker == "roopa"
    assert get_language_by_bcp47("od-IN").tts_model == "bulbul:v3"
    assert get_language_by_bcp47("hi-IN").tts_model == "bulbul:v4-flash"


def test_languages_endpoint_and_regional_session_speak(tmp_path: Path) -> None:
    test_settings = Settings(
        _env_file=None,
        sarvam_api_key="sk_dummy_unit_test",
        data_dir=tmp_path / "data",
        app_env="test",
    )
    app.dependency_overrides[get_settings] = lambda: test_settings
    client = TestClient(app)

    try:
        r_langs = client.get("/api/languages")
        assert r_langs.status_code == 200
        assert len(r_langs.json()) == 11

        # Create South (Tamil) and East (Bengali) sessions
        for code, bcp47, sample in [
            ("ta", "ta-IN", "வணக்கம்"),
            ("bn", "bn-IN", "নমস্কার"),
            ("od", "od-IN", "ନମସ୍କାର"),
        ]:
            s = client.post("/api/sessions", json={"language": code})
            assert s.status_code == 201
            assert s.json()["language"] == code
            sid = s.json()["id"]

            with patch(
                "app.sarvam.bulbul.BulbulTTSClient.synthesize",
                return_value=(b"\xff\xf3mp3", "audio/mpeg"),
            ) as mock_synth:
                r_spk = client.post(
                    f"/api/sessions/{sid}/speak",
                    json={"text": sample, "language_code": bcp47},
                )
            assert r_spk.status_code == 200
            assert mock_synth.call_args.kwargs["language_code"] == bcp47
            client.delete(f"/api/sessions/{sid}")
    finally:
        app.dependency_overrides.clear()
