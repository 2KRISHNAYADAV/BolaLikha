"""Phase 2 unit tests: DB store, passages, retrieval, timestamp alignment, and API routes."""

from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient
import pytest

from app.core.config import Settings, get_settings
from app.core.db import SessionStore, validate_session_id
from app.core.passages import quote_exists_in_page, split_document_into_passages
from app.core.retrieval import retrieve_top_passages
from app.main import app
from app.models.schemas import (
    Claim,
    DocumentBlock,
    DocumentPage,
    ParsedDocument,
    SellerQuestion,
    TranscriptSegment,
    TranscriptWord,
)
from app.sarvam.chat import align_quote_to_timestamps
from app.sarvam.prism import PrismDecision


def _sample_doc() -> ParsedDocument:
    return ParsedDocument(
        job_id="job_1",
        status="completed",
        total_pages=4,
        pages=[
            DocumentPage(
                page_num=1,
                blocks=[
                    DocumentBlock(
                        block_id="p1-b1",
                        layout_tag="table",
                        reading_order=1,
                        text="<table><tr><td>Premium Paying Term</td><td>5 years</td></tr><tr><td>Annual Premium</td><td>Rs. 50,000 per year</td></tr></table>",
                    )
                ],
                full_text="Premium Paying Term 5 years Annual Premium Rs. 50,000 per year",
            ),
            DocumentPage(
                page_num=2,
                blocks=[
                    DocumentBlock(
                        block_id="p2-b1",
                        layout_tag="paragraph",
                        reading_order=1,
                        text="Returns under Suraksha Plus are NOT guaranteed. There is NO guaranteed 10% or 12% annual return under Suraksha Plus.",
                    )
                ],
                full_text="Returns under Suraksha Plus are NOT guaranteed. There is NO guaranteed 10% or 12% annual return under Suraksha Plus.",
            ),
            DocumentPage(
                page_num=3,
                blocks=[
                    DocumentBlock(
                        block_id="p3-b1",
                        layout_tag="paragraph",
                        reading_order=1,
                        text="This policy has a lock-in period of 5 completed policy years. Year 1 surrender value is 0% of total premiums paid (100% forfeited).",
                    )
                ],
                full_text="This policy has a lock-in period of 5 completed policy years. Year 1 surrender value is 0% of total premiums paid (100% forfeited).",
            ),
            DocumentPage(
                page_num=4,
                blocks=[
                    DocumentBlock(
                        block_id="p4-b1",
                        layout_tag="paragraph",
                        reading_order=1,
                        text="Free-look cancellation within 30 days from the date you receive the policy document.",
                    )
                ],
                full_text="Free-look cancellation within 30 days from the date you receive the policy document.",
            ),
        ],
    )


def test_session_store_crud_and_delete_wipes_files(tmp_path: Path) -> None:
    store = SessionStore(tmp_path / "test.db", tmp_path / "uploads")
    session = store.create_session(language="hi", permission_confirmed=True)
    sid = session["id"]
    upload_dir = store.session_upload_dir(sid)
    audio = upload_dir / "note.wav"
    audio.write_bytes(b"RIFF")

    store.update_session(sid, audio_path=str(audio), audio_filename="note.wav")
    fetched = store.get_session(sid)
    assert fetched is not None
    assert fetched["audio_filename"] == "note.wav"

    assert store.delete_session(sid) is True
    assert store.get_session(sid) is None
    assert not upload_dir.exists()

    with pytest.raises(ValueError):
        validate_session_id("../etc/passwd")


def test_retrieval_ranks_matching_page_first() -> None:
    passages = split_document_into_passages(_sample_doc())

    c_ret = Claim(
        id="c1",
        text_original="Guaranteed 12% return milega",
        text_english="Guaranteed 12% annual return",
        type="returns",
        numbers=["12%"],
    )
    top_ret = retrieve_top_passages(c_ret, passages, top_k=3)
    assert top_ret and top_ret[0].page_num == 2

    c_wd = Claim(
        id="c2",
        text_original="1 saal baad poora paisa nikaal sakte hain zero charge",
        text_english="Withdraw full money after 1 year with zero charge",
        type="withdrawal",
        numbers=["1 year"],
    )
    top_wd = retrieve_top_passages(c_wd, passages, top_k=3)
    assert top_wd and top_wd[0].page_num == 3

    c_ppt = Claim(
        id="c3",
        text_original="Sirf 5 saal premium Rs. 50,000 har saal",
        text_english="Pay Rs. 50,000 premium for 5 years",
        type="premium_term",
        numbers=["5 years", "Rs. 50,000"],
    )
    top_ppt = retrieve_top_passages(c_ppt, passages, top_k=3)
    assert top_ppt and top_ppt[0].page_num == 1


def test_quote_exists_handles_html_tables_and_rejects_fake_quote() -> None:
    html_table = "<table><tr><td>Premium Paying Term</td><td>5 years</td></tr></table>"
    assert quote_exists_in_page("Premium Paying Term 5 years", html_table) is True
    assert quote_exists_in_page("Guaranteed 12% return every year", html_table) is False


def test_align_quote_to_words_and_segments() -> None:
    words = [
        TranscriptWord(text="Namaste", start=0.0, end=0.4),
        TranscriptWord(text="sir", start=0.4, end=0.7),
        TranscriptWord(text="guaranteed", start=5.1, end=5.7),
        TranscriptWord(text="12%", start=5.7, end=6.1),
        TranscriptWord(text="return", start=6.1, end=6.6),
    ]
    start, end = align_quote_to_timestamps("guaranteed 12% return", words, [])
    assert start == pytest.approx(5.1)
    assert end == pytest.approx(6.6)

    segs = [
        TranscriptSegment(text="Namaste sir welcome", start=0.0, end=2.0, speaker_id="0"),
        TranscriptSegment(text="guaranteed 12% milega har saal", start=2.5, end=5.0, speaker_id="1"),
    ]
    s2, e2 = align_quote_to_timestamps("guaranteed 12% milega", [], segs)
    assert s2 == pytest.approx(2.5)
    assert e2 == pytest.approx(5.0)


def test_api_routes_memory_flow_permissions_and_cleanup(tmp_path: Path) -> None:
    test_settings = Settings(
        _env_file=None,
        sarvam_api_key="sk_dummy_unit_test",
        data_dir=tmp_path / "data",
        app_env="test",
    )
    app.dependency_overrides[get_settings] = lambda: test_settings
    client = TestClient(app)

    try:
        # 1. Create session
        r = client.post("/api/sessions", json={"language": "hi", "permission_confirmed": False})
        assert r.status_code == 201
        sid = r.json()["id"]

        # 2. Recording without permission must be rejected
        r_perm = client.post(
            f"/api/sessions/{sid}/audio",
            data={"source": "recording", "permission_confirmed": "false"},
            files={"file": ("clip.wav", b"RIFFdata", "audio/wav")},
        )
        assert r_perm.status_code == 400

        # 3. Memory flow extracts claims (mocked strictly in unit test)
        fake_claim = Claim(
            id="c_mem1",
            text_original="Guaranteed 12% return milega",
            text_english="Guaranteed 12% return",
            type="returns",
            numbers=["12%"],
            source="memory",
        )
        with patch("app.sarvam.chat.SarvamChatClient.extract_claims", return_value=[fake_claim]):
            r_mem = client.post(
                f"/api/sessions/{sid}/audio",
                data={"source": "memory", "memory_text": "Agent said guaranteed 12% return."},
            )
        assert r_mem.status_code == 200
        assert r_mem.json()["claims"][0]["source"] == "memory"

        # 4. Seed document via store and edit claims via PUT
        store = SessionStore(test_settings.db_path, test_settings.uploads_dir)
        store.update_session(sid, document=_sample_doc().model_dump())
        r_put = client.put(f"/api/sessions/{sid}/claims", json={"claims": [fake_claim.model_dump()]})
        assert r_put.status_code == 200

        # 5. Check + Report (Prism mocked strictly in unit test)
        fake_decision = PrismDecision(
            verdict="contradicted",
            probability=0.91,
            confidence=0.88,
            probabilities={"contradicted": 0.91, "written": 0.03, "not_found": 0.03, "unclear": 0.03},
            selected_passage_index=0,
        )
        fake_q = [
            SellerQuestion(
                question_english="Can you show where 12% return is written?",
                question_hindi="क्या आप दिखा सकते हैं कि 12% रिटर्न कहाँ लिखा है?",
                related_claim_id="c_mem1",
            )
        ]
        with (
            patch(
                "app.sarvam.prism.SarvamPrismClient.decide_verdict",
                return_value=fake_decision,
            ),
            patch(
                "app.sarvam.chat.SarvamChatClient.generate_questions",
                return_value=fake_q,
            ),
        ):
            r_check = client.post(f"/api/sessions/{sid}/check")
        assert r_check.status_code == 200
        rep = client.get(f"/api/sessions/{sid}/report").json()
        assert rep["verdicts"][0]["verdict"] == "contradicted"
        assert rep["verdicts"][0]["number_check"]["status"] == "mismatch"
        assert rep["verdicts"][0]["evidence"]["verified_in_document"] is True
        assert "not legal or financial advice" in rep["disclaimer"]

        # 6. Phase 4 stubs return honest 501 (never fake audio/letter)
        assert client.post(f"/api/sessions/{sid}/speak", json={"text": "नमस्ते"}).status_code == 501
        assert (
            client.post(
                f"/api/sessions/{sid}/letter",
                json={"policy_type": "life", "document_received_date": "2026-12-10"},
            ).status_code
            == 501
        )

        # 7. Delete session
        assert client.delete(f"/api/sessions/{sid}").status_code == 200
        assert client.get(f"/api/sessions/{sid}").status_code == 404
    finally:
        app.dependency_overrides.clear()
