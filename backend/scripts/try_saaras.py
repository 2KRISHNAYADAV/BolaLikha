"""Standalone Phase 1 smoke script for Sarvam Saaras v4 STT.

Usage (from backend/):
    python scripts/try_saaras.py path/to/recording.wav
    python scripts/try_saaras.py path/to/long_call.mp3 --batch
"""

import argparse
from pathlib import Path
import sys

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from app.core.config import get_settings
from app.core.masking import mask_sensitive_text
from app.sarvam.http import SarvamHTTPClient
from app.sarvam.saaras import SaarasClient


def main() -> None:
    parser = argparse.ArgumentParser(description="Test Saaras v4 STT on a local audio file.")
    parser.add_argument("audio_file", type=Path, help="Path to audio file (.wav, .mp3, .m4a, .ogg, .webm)")
    parser.add_argument("--batch", action="store_true", help="Use Batch API with speaker diarization")
    parser.add_argument("--lang", default="unknown", help="BCP-47 language code or 'unknown'")
    args = parser.parse_args()

    settings = get_settings()
    api_key = settings.require_api_key()

    with SarvamHTTPClient(
        api_key=api_key,
        base_url=settings.sarvam_base_url,
        timeout_seconds=settings.sarvam_timeout_seconds,
        max_retries=settings.sarvam_max_retries,
        retry_base_seconds=settings.sarvam_retry_base_seconds,
    ) as http:
        client = SaarasClient(http, model=settings.sarvam_stt_model, mode=settings.sarvam_stt_mode)
        if args.batch:
            result = client.transcribe_batch(args.audio_file, language_code=args.lang)
        else:
            result = client.transcribe_sync(args.audio_file, language_code=args.lang)

    print("=== Saaras Result ===")
    print(f"request_id          : {result.request_id}")
    print(f"used_batch          : {result.used_batch}")
    print(f"language_code       : {result.language_code}")
    print(f"language_probability: {result.language_probability}")
    print(f"word_count          : {len(result.words)}")
    print(f"segment_count       : {len(result.segments)}")
    print("\n--- Transcript (masked) ---")
    print(mask_sensitive_text(result.transcript))

    if result.words:
        print("\n--- First 8 word timestamps ---")
        for w in result.words[:8]:
            print(f"  {w.start:5.2f}s - {w.end:5.2f}s : {w.text}")

    if result.segments:
        print("\n--- Segments ---")
        for s in result.segments[:8]:
            spk = f"[speaker {s.speaker_id}] " if s.speaker_id is not None else ""
            print(f"  {s.start:5.2f}s - {s.end:5.2f}s {spk}{mask_sensitive_text(s.text)}")


if __name__ == "__main__":
    main()
