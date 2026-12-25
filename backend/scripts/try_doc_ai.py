"""Standalone Phase 1 smoke script for Sarvam Document AI Parse.

Usage (from backend/):
    python scripts/try_doc_ai.py ../sample_data/suraksha_plus.pdf
    python scripts/try_doc_ai.py page1.jpg page2.jpg --lang hi-IN
"""

import argparse
from pathlib import Path
import sys

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from app.core.config import get_settings
from app.core.masking import mask_sensitive_text
from app.sarvam.doc_ai import DocumentAIClient
from app.sarvam.http import SarvamHTTPClient


def main() -> None:
    parser = argparse.ArgumentParser(description="Test Sarvam Document AI Parse on PDF or images.")
    parser.add_argument("files", nargs="+", type=Path, help="Document file path(s)")
    parser.add_argument("--lang", default="en-IN", help="BCP-47 language code (default: en-IN)")
    parser.add_argument("--raw-keys", action="store_true", help="Print top-level raw JSON keys for verification")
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
        client = DocumentAIClient(http)
        if args.raw_keys:
            job_id = client.submit_parse_job(args.files, language=args.lang)
            status = client.wait_for_job(job_id)
            raw = client.get_results(job_id)
            print("RAW STATUS KEYS:", list(status.keys()), "status=", status.get("status"))
            print("RAW RESULT KEYS:", list(raw.keys()))
            docs = raw.get("documents") or []
            if docs:
                print("RAW DOC KEYS:", list(docs[0].keys()))
                pages = docs[0].get("pages") or []
                if pages:
                    print("RAW PAGE KEYS:", list(pages[0].keys()))
                    blocks = pages[0].get("blocks") or []
                    if blocks:
                        print("RAW BLOCK KEYS:", list(blocks[0].keys()))
            parsed = client.normalize_results(job_id, str(status.get("status", "")), raw)
        else:
            parsed = client.parse_files(args.files, language=args.lang)

    print("=== Document AI Result ===")
    print(f"job_id     : {parsed.job_id}")
    print(f"status     : {parsed.status}")
    print(f"total_pages: {parsed.total_pages}")

    for page in parsed.pages:
        print(f"\n--- Page {page.page_num} ({len(page.blocks)} blocks) ---")
        preview = mask_sensitive_text(page.full_text[:500])
        print(preview)
        if len(page.full_text) > 500:
            print("  ... (truncated)")


if __name__ == "__main__":
    main()
