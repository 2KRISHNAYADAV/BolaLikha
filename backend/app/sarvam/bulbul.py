"""Sarvam Bulbul Text-to-Speech client (POST /text-to-speech).

Verified against docs.sarvam.ai:
- Defaulting to latest `bulbul:v4-flash` with persona IDs (e.g. `simran_hi_conversation`).
  Short v3 names like `shubh` are NOT valid on `bulbul:v4-flash` (returns HTTP 400).
- Returns JSON `{request_id, audios: [base64_string]}`; we decode and return raw audio bytes.
"""

import base64

from app.sarvam.http import SarvamAPIError, SarvamHTTPClient

CODEC_MEDIA_TYPES = {
    "mp3": "audio/mpeg",
    "wav": "audio/wav",
    "opus": "audio/opus",
    "aac": "audio/aac",
    "flac": "audio/flac",
}


class BulbulTTSClient:
    """Client for POST /text-to-speech."""

    def __init__(
        self,
        http: SarvamHTTPClient,
        *,
        model: str = "bulbul:v4-flash",
        speaker: str = "simran_hi_conversation",
    ) -> None:
        self.http = http
        self.model = model
        self.speaker = speaker

    def synthesize(
        self,
        text: str,
        *,
        language_code: str = "hi-IN",
        pace: float = 0.95,
        output_audio_codec: str = "mp3",
    ) -> tuple[bytes, str]:
        """Synthesize text into audio bytes and return (audio_bytes, media_type)."""
        cleaned = text.strip()
        if not cleaned:
            raise ValueError("Text to speak cannot be empty.")
        if len(cleaned) > 2500:
            raise ValueError("Text exceeds Bulbul 2500-character limit.")

        body = {
            "text": cleaned,
            "language_code": language_code,
            "model": self.model,
            "speaker": self.speaker,
            "pace": pace,
            "output_audio_codec": output_audio_codec,
        }
        response = self.http.request("POST", "/text-to-speech", json=body)
        payload = response.json()
        audios = payload.get("audios") or []
        if not audios or not isinstance(audios[0], str):
            raise SarvamAPIError(
                f"Bulbul TTS response missing base64 audio payload: {str(payload)[:250]}",
                endpoint="/text-to-speech",
            )
        try:
            audio_bytes = base64.b64decode(audios[0])
        except Exception as exc:
            raise SarvamAPIError(
                f"Failed to decode base64 audio from Bulbul TTS: {exc}",
                endpoint="/text-to-speech",
            ) from exc

        media_type = CODEC_MEDIA_TYPES.get(output_audio_codec, "application/octet-stream")
        return audio_bytes, media_type
