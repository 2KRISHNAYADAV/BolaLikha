"""Unit tests for the deterministic 5-point policy clause scanner."""

from pathlib import Path

from fastapi.testclient import TestClient

from app.api import routes
from app.core.db import SessionStore
from app.core.redflags import scan_policy_red_flags
from app.main import app
from app.models.schemas import DocumentPage, ParsedDocument


def _sample_doc() -> ParsedDocument:
    return ParsedDocument(
        job_id="job_test",
        status="completed",
        total_pages=3,
        pages=[
            DocumentPage(
                page_num=1,
                full_text=(
                    "Cooling-off / free-look period is 30 calendar days from receipt of the policy document. "
                    "Contact agent at 9876543210."
                ),
            ),
            DocumentPage(
                page_num=2,
                full_text=(
                    "Suraksha Plus does not guarantee a 12% annual return. "
                    "Any value shown is illustrative and may be higher or lower."
                ),
            ),
            DocumentPage(
                page_num=3,
                full_text=(
                    "The policyholder cannot withdraw the full policy value at any time. "
                    "A partial withdrawal is permitted only after 5 policy years. "
                    "Surrender value may be less than total contributions paid."
                ),
            ),
        ],
    )


def test_scan_policy_red_flags_finds_verified_quotes_and_marks_missing() -> None:
    items = {item.id: item for item in scan_policy_red_flags(_sample_doc())}
    assert len(items) == 5
    assert items["free_look"].found is True
    assert items["free_look"].page_num == 1
    assert "9876543210" not in (items["free_look"].quote or "")
    assert items["returns"].found is True
    assert items["returns"].page_num == 2
    assert "does not guarantee" in (items["returns"].quote or "").lower()
    assert items["lock_in"].found is True
    assert items["lock_in"].page_num == 3
    assert items["charges"].found is True
    assert items["charges"].page_num == 3
    # No waiting period / exclusion text in this sample -> must stay found=False.
    assert items["waiting_exclusions"].found is False
    assert items["waiting_exclusions"].quote is None


def test_red_flags_route_requires_document_and_returns_items(tmp_path: Path) -> None:
    store = SessionStore(tmp_path / "test.db", tmp_path / "uploads")
    session = store.create_session(language="en")
    app.dependency_overrides[routes.get_store] = lambda: store
    try:
        client = TestClient(app)
        missing = client.get(f"/api/sessions/{session['id']}/red-flags")
        assert missing.status_code == 400

        store.update_session(session["id"], document=_sample_doc().model_dump())
        ok = client.get(f"/api/sessions/{session['id']}/red-flags")
        assert ok.status_code == 200
        body = ok.json()
        assert body["document_pages"] == 3
        assert len(body["items"]) == 5
    finally:
        app.dependency_overrides.clear()
