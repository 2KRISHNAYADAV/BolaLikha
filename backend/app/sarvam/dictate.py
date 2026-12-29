"""Sarvam Dictate API client (POST /v2/dictate).

Live-verified against api.sarvam.ai:
- Current docs snippets show `model=dictate` and string vocabulary arrays, but
  live POST /v2/dictate requires `model="dictate-v1"` (or dated snapshots) and
  `vocabulary` as a JSON array of objects: `[{"word": "..."}]`.
- Turns messy spoken recollection (fillers, code-mixing, numbers) into clean,
  editable claim text and returns phonetic vocabulary `corrections[]`.
"""

import json
from pathlib import Path
from typing import Any

from app.sarvam.http import SarvamAPIError, SarvamHTTPClient
from app.sarvam.saaras import ALLOWED_CONTENT_TYPES

FINANCIAL_VOCABULARY: list[str] = [
    "Suraksha Plus",
    "free-look",
    "surrender value",
    "surrender charge",
    "lock-in",
    "premium paying term",
    "sum assured",
    "maturity benefit",
    "ULIP",
    "fixed deposit",
    "FD",
    "EMI",
    "prepayment penalty",
    "processing fee",
    "grace period",
    "paid-up",
    "GST",
    "reversionary bonus",
]


class SarvamDictateClient:
    """Client for POST /v2/dictate (short clips up to 30 seconds)."""

    def __init__(
        self,
        http: SarvamHTTPClient,
        *,
        model: str = "dictate-v1",
    ) -> None:
        self.http = http
        self.model = model

    def dictate(
        self,
        audio_path: Path,
        *,
        vocabulary: list[str] | None = None,
        context_text: str = "Buyer recalling spoken insurance, loan, or fixed deposit promises afterwards.",
    ) -> dict[str, Any]:
        """Polish a short spoken recollection clip and return normalized fields."""
        if not audio_path.exists():
            raise FileNotFoundError(f"Audio file not found: {audio_path}")

        ext = audio_path.suffix.lower()
        mime = ALLOWED_CONTENT_TYPES.get(ext, "application/octet-stream")
        terms = vocabulary if vocabulary is not None else FINANCIAL_VOCABULARY
        vocab_payload = [{"word": term} for term in terms[:1000] if term.strip()]

        data = {
            "model": self.model,
            "vocabulary": json.dumps(vocab_payload, ensure_ascii=False),
            "context": json.dumps({"text": context_text}, ensure_ascii=False),
        }
        with audio_path.open("rb") as fh:
            response = self.http.request(
                "POST",
                "/v2/dictate",
                files={"file": (audio_path.name, fh, mime)},
                data=data,
            )

        payload = response.json()
        text = payload.get("text")
        if not isinstance(text, str) or not text.strip():
            raise SarvamAPIError(
                f"Sarvam Dictate response missing polished text: {str(payload)[:250]}",
                endpoint="/v2/dictate",
            )

        corrections_raw = payload.get("corrections") or []
        corrections = [
            {
                "heard": str(c.get("heard", "")),
                "wrote": str(c.get("wrote", "")),
                "source": str(c.get("source", "vocabulary")),
            }
            for c in corrections_raw
            if isinstance(c, dict) and c.get("heard") and c.get("wrote")
        ]

        return {
            "text": text.strip(),
            "transcript": str(payload.get("transcript") or text).strip(),
            "language_code": str(payload.get("language_code") or "hi-IN"),
            "model": str(payload.get("model") or self.model),
            "corrections": corrections,
        }
