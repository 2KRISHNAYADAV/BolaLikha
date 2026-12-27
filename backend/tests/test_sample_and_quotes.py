"""Tests for clean wrapped-PDF sentence quotes and 1-click sample PDF route."""

from fastapi.testclient import TestClient

from app.core.evidence import passage_to_clean_lines, select_best_verified_line
from app.main import app
from app.models.schemas import Passage


def test_passage_joins_soft_pdf_line_wraps_into_full_sentence() -> None:
    raw = (
        "We shall cover the Reasonable and Customary Charges for the following\n"
        "Medical Expenses incurred\n"
        "by You if during the Policy Period, You require Hospitalization on the written\n"
        "Medical Advice of a\n"
        "Medical Practitioner, for any Illness or Injury.\n\n"
        "Second paragraph starts here with waiting period details."
    )
    lines = passage_to_clean_lines(raw)
    assert len(lines) == 2
    assert lines[0].startswith("We shall cover the Reasonable and Customary Charges")
    assert "Medical Advice of a Medical Practitioner" in lines[0]
    assert lines[0].endswith("Illness or Injury.")
    assert lines[1] == "Second paragraph starts here with waiting period details."

    passage = Passage(id="p14-1", page_num=14, text=raw)
    ev = select_best_verified_line(
        "Hospitalization expenses are covered on written medical advice.",
        [],
        passage,
        raw,
    )
    assert ev is not None
    assert ev.verified_in_document is True
    assert ev.quote.startswith("We shall cover")


def test_long_quote_trims_cleanly_at_word_boundary() -> None:
    long_sentence = ("Hospitalization expenses covered under standard terms " * 10).strip() + "."
    passage = Passage(id="p1-1", page_num=1, text=long_sentence)
    ev = select_best_verified_line("hospitalization expenses", [], passage, long_sentence)
    assert ev is not None
    assert len(ev.quote) <= 320
    assert not ev.quote.endswith("covere")
    assert ev.quote in long_sentence


def test_sample_suraksha_plus_pdf_endpoint() -> None:
    client = TestClient(app)
    resp = client.get("/api/sample/suraksha-plus.pdf")
    assert resp.status_code == 200
    assert resp.headers["content-type"].startswith("application/pdf")
    assert resp.content.startswith(b"%PDF")
