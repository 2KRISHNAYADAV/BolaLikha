"""Sarvam Translate client (POST /translate).

Verified against docs.sarvam.ai:
- Model `sarvam-translate:v1` supports all 22 scheduled Indian languages + English
  (formal style, max 2,000 characters per request).
- Returns JSON `{request_id, translated_text, source_language_code}`.
- Uses `numerals_format="international"` so amounts, years, and percentages
  remain easy to compare alongside the original English document quote.
"""

from app.sarvam.http import SarvamAPIError, SarvamHTTPClient

MAX_TRANSLATE_CHARS = 2000


class SarvamTranslateClient:
    """Client for POST /translate."""

    def __init__(
        self,
        http: SarvamHTTPClient,
        *,
        model: str = "sarvam-translate:v1",
    ) -> None:
        self.http = http
        self.model = model

    def translate(
        self,
        text: str,
        *,
        target_language_code: str,
        source_language_code: str = "en-IN",
        numerals_format: str = "international",
    ) -> tuple[str, str]:
        """Translate text and return (translated_text, resolved_source_language_code)."""
        cleaned = text.strip()
        if not cleaned:
            raise ValueError("Text to translate cannot be empty.")
        if len(cleaned) > MAX_TRANSLATE_CHARS:
            raise ValueError(
                f"Text exceeds Sarvam Translate {MAX_TRANSLATE_CHARS}-character limit."
            )

        if source_language_code == target_language_code:
            return cleaned, source_language_code

        body = {
            "input": cleaned,
            "source_language_code": source_language_code,
            "target_language_code": target_language_code,
            "model": self.model,
            "numerals_format": numerals_format,
        }
        response = self.http.request("POST", "/translate", json=body)
        payload = response.json()
        translated = payload.get("translated_text")
        if not isinstance(translated, str) or not translated.strip():
            raise SarvamAPIError(
                f"Sarvam Translate response missing translated_text: {str(payload)[:250]}",
                endpoint="/translate",
            )
        resolved_source = str(payload.get("source_language_code") or source_language_code)
        return translated.strip(), resolved_source
