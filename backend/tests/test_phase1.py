"""Phase 1 unit tests for config, masking, HTTP retries, Saaras, Doc AI, and sample PDF.

Mocks (httpx.MockTransport) are strictly confined to unit tests, never app code.
"""

from pathlib import Path
import httpx
import pytest

from app.core.config import Settings
from app.core.masking import mask_sensitive_text
from app.sarvam.doc_ai import DocumentAIClient
from app.sarvam.http import SarvamAPIError, SarvamHTTPClient
from app.sarvam.saaras import SaarasClient

REPO_ROOT = Path(__file__).resolve().parents[2]


def test_masking_hides_pii_but_preserves_policy_numbers() -> None:
    raw = (
        "Call me on +91 98765 43210 or 9876543210. Email ravi.kumar@example.com, "
        "PAN ABCDE1234F, Aadhaar 1234 5678 9012, A/C 12345678901234. "
        "Pay Rs. 50,000 per year for 5 years, get Rs 5,00,000 at 7.5% after 30 days in 2026."
    )
    masked = mask_sensitive_text(raw)
    assert "98765" not in masked
    assert "ravi.kumar@example.com" not in masked
    assert "ABCDE1234F" not in masked
    assert "1234 5678 9012" not in masked
    assert "12345678901234" not in masked
    assert "[PHONE]" in masked
    assert "[EMAIL]" in masked
    assert "[PAN]" in masked
    assert "[ID_NUMBER]" in masked
    assert "[ACCOUNT]" in masked
    # Policy figures stay intact for Python number checks
    assert "Rs. 50,000" in masked
    assert "5 years" in masked
    assert "Rs 5,00,000" in masked
    assert "7.5%" in masked
    assert "30 days" in masked
    assert "2026" in masked


def test_settings_hides_secret_in_repr_and_validates_missing_key() -> None:
    s = Settings(_env_file=None, sarvam_api_key="sk_test_secret_value")
    assert "sk_test_secret_value" not in repr(s)
    assert s.require_api_key() == "sk_test_secret_value"

    empty = Settings(_env_file=None, sarvam_api_key="")
    with pytest.raises(RuntimeError, match="SARVAM_API_KEY"):
        empty.require_api_key()


def test_http_client_retries_429_and_succeeds() -> None:
    calls = 0
    sleeps: list[float] = []

    def handler(request: httpx.Request) -> httpx.Response:
        nonlocal calls
        calls += 1
        assert request.headers["api-subscription-key"] == "sk_dummy"
        if calls == 1:
            return httpx.Response(429, headers={"Retry-After": "0.5"}, text="rate limited")
        return httpx.Response(200, json={"ok": True})

    with SarvamHTTPClient(
        api_key="sk_dummy",
        max_retries=2,
        transport=httpx.MockTransport(handler),
        sleep_fn=sleeps.append,
    ) as client:
        resp = client.request("GET", "/health")

    assert resp.json() == {"ok": True}
    assert calls == 2
    assert sleeps == [0.5]


def test_http_client_fails_fast_on_401_without_exposing_key() -> None:
    calls = 0

    def handler(request: httpx.Request) -> httpx.Response:
        nonlocal calls
        calls += 1
        return httpx.Response(401, text="Unauthorized")

    with SarvamHTTPClient(
        api_key="sk_super_secret",
        max_retries=3,
        transport=httpx.MockTransport(handler),
        sleep_fn=lambda _: None,
    ) as client:
        with pytest.raises(SarvamAPIError) as exc_info:
            client.request("GET", "/test")

    assert calls == 1
    assert exc_info.value.status_code == 401
    assert "sk_super_secret" not in str(exc_info.value)


def test_saaras_sync_sends_v4_codemix_word_timestamps(tmp_path: Path) -> None:
    audio_file = tmp_path / "clip.wav"
    audio_file.write_bytes(b"RIFFfakewav")

    seen: dict[str, str] = {}

    def handler(request: httpx.Request) -> httpx.Response:
        seen["path"] = request.url.path
        body = request.content.decode("latin-1", errors="ignore")
        seen["body"] = body
        return httpx.Response(
            200,
            json={
                "request_id": "req_123",
                "transcript": "Sirf 5 saal premium bharna hai.",
                "language_code": "hi-IN",
                "language_probability": 0.94,
                "words": [
                    {"text": "Sirf", "start": 0.2, "end": 0.5},
                    {"text": "5", "start": 0.5, "end": 0.8},
                ],
            },
        )

    with SarvamHTTPClient(api_key="sk_dummy", transport=httpx.MockTransport(handler)) as http:
        res = SaarasClient(http).transcribe_sync(audio_file)

    assert seen["path"] == "/speech-to-text"
    assert "saaras:v4" in seen["body"]
    assert "codemix" in seen["body"]
    assert "word" in seen["body"]
    assert res.request_id == "req_123"
    assert res.language_probability == pytest.approx(0.94)
    assert len(res.words) == 2
    assert res.words[1].text == "5"


def test_saaras_parses_batch_diarized_transcript() -> None:
    payload = {
        "request_id": "req_batch",
        "transcript": "Hello sir. Guaranteed 12% milega.",
        "language_code": "hi-IN",
        "diarized_transcript": {
            "entries": [
                {
                    "speaker_id": "0",
                    "transcript": "Hello sir.",
                    "start_time_seconds": 0.0,
                    "end_time_seconds": 1.1,
                },
                {
                    "speaker_id": "1",
                    "transcript": "Guaranteed 12% milega.",
                    "start_time_seconds": 1.5,
                    "end_time_seconds": 3.4,
                },
            ]
        },
    }
    res = SaarasClient._parse_payload(payload, used_batch=True)
    assert res.used_batch is True
    assert len(res.segments) == 2
    assert res.segments[1].speaker_id == "1"
    assert res.segments[1].start == pytest.approx(1.5)


def test_doc_ai_uses_parse_endpoint_and_normalizes_pages(tmp_path: Path) -> None:
    pdf_file = tmp_path / "doc.pdf"
    pdf_file.write_bytes(b"%PDF-1.4\n")
    paths_seen: list[str] = []

    def handler(request: httpx.Request) -> httpx.Response:
        paths_seen.append(f"{request.method} {request.url.path}")
        if request.url.path == "/doc-ai/v1/job/parse":
            return httpx.Response(200, json={"job_id": "job_42", "status": "pending"})
        if request.url.path == "/doc-ai/v1/job/job_42/status":
            return httpx.Response(200, json={"job_id": "job_42", "status": "completed"})
        if request.url.path == "/doc-ai/v1/job/job_42/results":
            return httpx.Response(
                200,
                json={
                    "job_id": "job_42",
                    "type": "digitise",
                    "documents": [
                        {
                            "pages": [
                                {
                                    "page_number": 2,
                                    "blocks": [
                                        {"text": "Second block", "reading_order": 2},
                                        {"text": "First block", "reading_order": 1},
                                    ],
                                }
                            ]
                        }
                    ],
                },
            )
        return httpx.Response(404)

    with SarvamHTTPClient(
        api_key="sk_dummy",
        transport=httpx.MockTransport(handler),
        sleep_fn=lambda _: None,
    ) as http:
        parsed = DocumentAIClient(http).parse_files([pdf_file], poll_interval_seconds=0.0)

    assert paths_seen == [
        "POST /doc-ai/v1/job/parse",
        "GET /doc-ai/v1/job/job_42/status",
        "GET /doc-ai/v1/job/job_42/results",
    ]
    assert parsed.total_pages == 1
    assert parsed.pages[0].page_num == 2
    assert parsed.pages[0].full_text == "First block\nSecond block"


def test_sample_suraksha_plus_pdf_exists_with_4_pages() -> None:
    pdf_path = REPO_ROOT / "sample_data" / "suraksha_plus.pdf"
    assert pdf_path.exists()
    data = pdf_path.read_bytes()
    assert data.startswith(b"%PDF-1.4")
    assert data.count(b"/Type /Page ") == 4
    assert b"FICTIONAL" in data
