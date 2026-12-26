"""Phase 3 unit tests: Python number checks, Prism client, safety gates, and 40-pair dataset."""

import json
from pathlib import Path

import httpx
import pytest

from app.core.evidence import apply_safety_gates, passage_to_clean_lines, select_best_verified_line
from app.core.numbers import compare_claim_and_passage, extract_quantities
from app.models.schemas import Claim, NumberCheckSummary, Passage
from app.sarvam.http import SarvamHTTPClient
from app.sarvam.prism import SarvamPrismClient

REPO_ROOT = Path(__file__).resolve().parents[2]


def test_number_extraction_units_and_negation() -> None:
    qs = extract_quantities("Pay Rs. 1 lakh or 50,000 for 5 saal (12 months extra) at 7.5%.")
    by_kind = {(q.kind, q.value) for q in qs}
    assert ("amount", 100000.0) in by_kind
    assert ("years", 5.0) in by_kind
    assert ("years", 1.0) in by_kind
    assert ("percent", 7.5) in by_kind

    neg_qs = extract_quantities("There is NO guaranteed 10% or 12% annual return.")
    pcts = [q for q in neg_qs if q.kind == "percent"]
    assert all(q.negated for q in pcts)

    hi_qs = extract_quantities("5 साल में 1 लाख और 12 प्रतिशत")
    hi_by_kind = {(q.kind, q.value) for q in hi_qs}
    assert ("years", 5.0) in hi_by_kind
    assert ("amount", 100000.0) in hi_by_kind
    assert ("percent", 12.0) in hi_by_kind


def test_number_compare_catches_negated_12_percent_and_zero_charge() -> None:
    r1 = compare_claim_and_passage(
        "Guaranteed 12% annual return",
        ["12%"],
        "Returns are NOT guaranteed. There is NO guaranteed 10% or 12% annual return.",
    )
    assert r1.status == "mismatch"

    r2 = compare_claim_and_passage(
        "Withdraw full money after 1 year with zero charge",
        ["1 year"],
        "Lock-in period of 5 years. Year 1 surrender value is 0% (100% forfeited). Heavy surrender charge applies.",
    )
    assert r2.status == "mismatch"

    r3 = compare_claim_and_passage(
        "Pay Rs. 50,000 per year for 5 years",
        ["Rs. 50,000", "5 years"],
        "Annual Premium: Rs. 50,000 per year. Premium Paying Term: 5 years.",
    )
    assert r3.status == "match"

    r4 = compare_claim_and_passage(
        "Free Rs. 1 lakh accidental hospital cash",
        ["Rs. 1 lakh"],
        "Policy covers savings and free-look cancellation within 30 days.",
    )
    assert r4.status == "inconclusive"

    r5 = compare_claim_and_passage(
        "10-year policy term and 5-year lock-in period",
        ["10 years", "5 years"],
        "Policy Term: 10 years. Lock-In Period: 5 completed policy years from commencement.",
    )
    assert r5.status == "match"

    r6 = compare_claim_and_passage(
        "On maturity you are guaranteed Rs. 3,85,000",
        ["Rs. 3,85,000"],
        "Guaranteed Basic Sum Assured is Rs. 2,50,000. The illustrative figure of Rs. 3,85,000 at 8% p.a. is NON-guaranteed.",
    )
    assert r6.status == "mismatch"


def test_prism_client_omits_generation_params_and_parses_choice() -> None:
    captured_body: dict = {}

    def handler(request: httpx.Request) -> httpx.Response:
        assert request.url.path == "/v2/systemone"
        nonlocal captured_body
        captured_body = json.loads(request.content.decode("utf-8"))
        return httpx.Response(
            200,
            json={
                "model": "sarvam-prism",
                "answers": {
                    "verdict": {
                        "type": "choice",
                        "choice": "contradicted",
                        "confidence": 0.84,
                        "probabilities": {
                            "written": 0.03,
                            "contradicted": 0.88,
                            "not_found": 0.05,
                            "unclear": 0.04,
                        },
                    },
                    "passage_index": {
                        "type": "choice",
                        "choice": "2",
                        "confidence": 0.78,
                        "probabilities": {"1": 0.1, "2": 0.85, "none": 0.05},
                    },
                },
                "usage": {"input_tokens": 120, "output_tokens": 0},
            },
        )

    claim = Claim(id="c1", text_original="12% guaranteed", text_english="12% guaranteed", type="returns", numbers=["12%"])
    passages = [
        Passage(id="p1-1", page_num=1, text="Annual premium Rs. 50,000."),
        Passage(id="p2-1", page_num=2, text="There is NO guaranteed 12% return."),
    ]
    with SarvamHTTPClient(api_key="sk_dummy", transport=httpx.MockTransport(handler)) as http:
        decision = SarvamPrismClient(http).decide_verdict(claim, passages)

    assert "temperature" not in captured_body
    assert "max_tokens" not in captured_body
    assert "stream" not in captured_body
    assert captured_body["model"] == "sarvam-prism"
    assert "criteria" in captured_body["questions"]["verdict"]
    assert "options" not in captured_body["questions"]["verdict"]
    assert decision.verdict == "contradicted"
    assert decision.probability == pytest.approx(0.88)
    assert decision.selected_passage_index == 1


def test_safety_gates_enforce_rules_f_g_h() -> None:
    passage = Passage(id="p2-1", page_num=2, text="Returns are NOT guaranteed. There is NO guaranteed 12% return.")
    mismatch = NumberCheckSummary(status="mismatch", claim_values=["12%"], passage_values=["NOT 12%"], note="mismatch")
    match = NumberCheckSummary(status="match", claim_values=["5 years"], passage_values=["5 years"], note="matched")

    # Rule (h1): bad audio -> unclear
    v_audio, msg_audio, _ = apply_safety_gates(
        prism_verdict="contradicted",
        prism_probability=0.95,
        selected_passage=passage,
        page_full_text=passage.text,
        claim_text="Guaranteed 12% return",
        claim_numbers=["12%"],
        number_check=mismatch,
        audio_source="recording",
        audio_language_probability=0.35,
    )
    assert v_audio == "unclear"
    assert "0.35" in msg_audio

    # Rule (h2): low Prism probability -> unclear
    v_low, _, _ = apply_safety_gates(
        prism_verdict="written",
        prism_probability=0.40,
        selected_passage=passage,
        page_full_text=passage.text,
        claim_text="Pay for 5 years",
        claim_numbers=["5 years"],
        number_check=match,
        audio_source="memory",
        audio_language_probability=None,
    )
    assert v_low == "unclear"

    # Rule (g): code number check disagrees with Prism -> unclear showing both values
    v_conflict, msg_conflict, _ = apply_safety_gates(
        prism_verdict="written",
        prism_probability=0.90,
        selected_passage=passage,
        page_full_text=passage.text,
        claim_text="Guaranteed 12% return",
        claim_numbers=["12%"],
        number_check=mismatch,
        audio_source="memory",
        audio_language_probability=None,
    )
    assert v_conflict == "unclear"
    assert "12%" in msg_conflict and "NOT 12%" in msg_conflict

    # Rule (f): missing line in parsed page -> unclear
    v_unverified, _, ev_none = apply_safety_gates(
        prism_verdict="written",
        prism_probability=0.90,
        selected_passage=passage,
        page_full_text="Completely unrelated page text with nothing matching.",
        claim_text="Guaranteed 12% return",
        claim_numbers=["12%"],
        number_check=NumberCheckSummary(status="not_applicable"),
        audio_source="memory",
        audio_language_probability=None,
    )
    assert v_unverified == "unclear"
    assert ev_none is None

    # Happy path: verified line kept
    v_ok, _, ev_ok = apply_safety_gates(
        prism_verdict="contradicted",
        prism_probability=0.90,
        selected_passage=passage,
        page_full_text=passage.text,
        claim_text="Guaranteed 12% return",
        claim_numbers=["12%"],
        number_check=mismatch,
        audio_source="memory",
        audio_language_probability=None,
    )
    assert v_ok == "contradicted"
    assert ev_ok is not None and ev_ok.verified_in_document and ev_ok.page_num == 2


def test_clean_lines_handles_html_table_and_verifies_on_page() -> None:
    html = "<table><tr><td>Premium Paying Term</td><td>5 years</td></tr><tr><td>Annual Premium</td><td>Rs. 50,000</td></tr></table>"
    lines = passage_to_clean_lines(html)
    assert "Premium Paying Term 5 years" in lines
    ev = select_best_verified_line("5 years premium", ["5 years"], Passage(id="p1-1", page_num=1, text=html), html)
    assert ev is not None and ev.quote == "Premium Paying Term 5 years"


def test_eval_pairs_40_schema_valid() -> None:
    path = REPO_ROOT / "sample_data" / "eval_pairs_40.json"
    data = json.loads(path.read_text(encoding="utf-8"))
    pairs = data["pairs"]
    assert len(pairs) == 40
    valid = {"written", "contradicted", "not_found", "unclear"}
    for p in pairs:
        assert p["expected"] in valid
        assert p["claim"].strip()
        assert p["passage"].strip()
