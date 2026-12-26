"""Tests for all 22 scheduled Indian languages + English (23 total) and TTS fallback."""

from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient

from app.core.config import Settings, get_settings
from app.core.languages import SUPPORTED_LANGUAGES, get_language_by_bcp47
from app.main import app


def test_supported_languages_cover_all_22_scheduled_plus_english() -> None:
    codes = {l.code for l in SUPPORTED_LANGUAGES}
    assert len(SUPPORTED_LANGUAGES) == 23
    assert {
        "hi", "en", "ta", "te", "kn", "ml", "bn", "od", "mr", "gu", "pa",
        "as", "mni", "brx", "ne", "ur", "ks", "doi", "kok", "mai", "sat", "sd", "sa",
    } == codes

    voice_langs = [l for l in SUPPORTED_LANGUAGES if l.tts_supported]
    assert len(voice_langs) == 11
    assert get_language_by_bcp47("ta-IN").tts_speaker == "ratan"
    assert get_language_by_bcp47("bn-IN").tts_speaker == "roopa"
    assert get_language_by_bcp47("od-IN").tts_model == "bulbul:v3"
    assert get_language_by_bcp47("hi-IN").tts_model == "bulbul:v4-flash"
    assert get_language_by_bcp47("as-IN").tts_supported is False


def test_languages_endpoint_and_regional_session_speak_and_fallback(tmp_path: Path) -> None:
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
        assert len(r_langs.json()) == 23
        assert sum(1 for l in r_langs.json() if l["tts_supported"]) == 11

        # Native Bulbul TTS routing (South + East)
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

        # Assamese (Saaras v4 STT supported, Bulbul TTS not yet supported -> clean hi-IN fallback)
        s_as = client.post("/api/sessions", json={"language": "as"})
        assert s_as.status_code == 201
        sid_as = s_as.json()["id"]
        with patch(
            "app.sarvam.bulbul.BulbulTTSClient.synthesize",
            return_value=(b"\xff\xf3mp3", "audio/mpeg"),
        ) as mock_fb:
            r_fb = client.post(
                f"/api/sessions/{sid_as}/speak",
                json={"text": "क्या यह कागज में लिखा है?", "language_code": "as-IN"},
            )
        assert r_fb.status_code == 200
        assert mock_fb.call_args.kwargs["language_code"] == "hi-IN"
        client.delete(f"/api/sessions/{sid_as}")
    finally:
        app.dependency_overrides.clear()
