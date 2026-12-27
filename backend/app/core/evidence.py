"""Strict evidence verification and conflict/uncertainty gating (rules f, g, h).

Enforces three non-negotiable safety invariants in plain Python:
- Rule (f): Any `written` or `contradicted` verdict MUST carry a real verbatim
  quote + page number verified inside the parsed page text. Otherwise -> `unclear`.
- Rule (g): If the Python number check and Prism disagree -> `unclear`, showing both values.
- Rule (h): Low audio probability or low Prism probability -> `unclear`.
"""

import re

from app.core.passages import quote_exists_in_page
from app.models.schemas import (
    Evidence,
    NumberCheckSummary,
    Passage,
    VerdictLabel,
)

AUDIO_PROB_THRESHOLD = 0.50
# Calibrated from initial 40-pair Prism run: ambiguous cases scored ~0.56-0.59,
# whereas clear written/contradicted cases scored >= 0.80.
PRISM_PROB_THRESHOLD = 0.70

_ROW_RE = re.compile(r"<tr[^>]*>(.*?)</tr>", re.IGNORECASE | re.DOTALL)
_CELL_RE = re.compile(r"<t[dh][^>]*>(.*?)</t[dh]>", re.IGNORECASE | re.DOTALL)
_SENT_SPLIT_RE = re.compile(r"(?<=[.!?])\s+")
_WORD_RE = re.compile(r"[a-z0-9%]+")


def _split_prose_sentences(text: str) -> list[str]:
    """Join soft PDF line wraps into full sentences while keeping paragraph breaks."""
    cleaned = re.sub(r"<[^>]+>", " ", text)
    lines: list[str] = []
    for para in re.split(r"\n\s*\n+", cleaned):
        unwrapped = re.sub(r"\s+", " ", para).strip()
        if not unwrapped:
            continue
        for seg in _SENT_SPLIT_RE.split(unwrapped):
            seg = seg.strip()
            if len(seg) >= 6:
                lines.append(seg)
    return lines


def passage_to_clean_lines(text: str) -> list[str]:
    """Turn a passage (including HTML tables from Doc AI) into clean verbatim lines."""
    lines: list[str] = []
    if "<tr" in text.lower():
        for row_html in _ROW_RE.findall(text):
            cells = [re.sub(r"<[^>]+>", " ", c).strip() for c in _CELL_RE.findall(row_html)]
            cells = [re.sub(r"\s+", " ", c) for c in cells if c]
            if cells:
                lines.append(" ".join(cells))
        # Also keep any non-table prose outside <table>...</table>
        outside = re.sub(r"<table[^>]*>.*?</table>", " ", text, flags=re.IGNORECASE | re.DOTALL)
        lines.extend(_split_prose_sentences(outside))
    else:
        lines.extend(_split_prose_sentences(text))
    return lines


def select_best_verified_line(
    claim_text: str,
    claim_numbers: list[str],
    passage: Passage,
    page_full_text: str,
) -> Evidence | None:
    """Pick the highest-overlap verbatim line from the passage and verify it on the page."""
    lines = passage_to_clean_lines(passage.text)
    if not lines:
        lines = [re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", passage.text)).strip()]

    q_tokens = set(_WORD_RE.findall(f"{claim_text} {' '.join(claim_numbers)}".lower()))
    best_line = ""
    best_score = -1.0
    for line in lines:
        if len(line) < 6:
            continue
        l_tokens = set(_WORD_RE.findall(line.lower()))
        overlap = len(q_tokens & l_tokens)
        # Prefer lines with negation/guarantee/charge signals when tied.
        bonus = 0.4 if re.search(r"\b(not|no|never|guaranteed|surrender|lock-in|premium|forfeited|days)\b", line, re.I) else 0.0
        score = overlap + bonus
        if score > best_score and quote_exists_in_page(line, page_full_text):
            best_score = score
            best_line = line

    if not best_line:
        return None
    quote = best_line if len(best_line) <= 320 else best_line[:320].rsplit(" ", 1)[0]
    return Evidence(
        quote=quote,
        page_num=passage.page_num,
        verified_in_document=True,
    )


def apply_safety_gates(
    *,
    prism_verdict: VerdictLabel,
    prism_probability: float,
    selected_passage: Passage | None,
    page_full_text: str,
    claim_text: str,
    claim_numbers: list[str],
    number_check: NumberCheckSummary,
    audio_source: str,
    audio_language_probability: float | None,
    prism_prob_threshold: float = PRISM_PROB_THRESHOLD,
    audio_prob_threshold: float = AUDIO_PROB_THRESHOLD,
) -> tuple[VerdictLabel, str, Evidence | None]:
    """Apply deterministic rules (h), (g), and (f) in order."""
    # Rule (h1): Bad / low-confidence audio cannot produce a strong verdict.
    if (
        audio_source == "recording"
        and audio_language_probability is not None
        and audio_language_probability < audio_prob_threshold
    ):
        return (
            "unclear",
            f"Audio clarity score ({audio_language_probability:.2f}) is too low to verify reliably. Please re-record in a quieter place or edit the claim text.",
            None,
        )

    # Rule (h2): Low Prism probability -> unclear.
    if prism_verdict != "not_found" and prism_probability < prism_prob_threshold:
        return (
            "unclear",
            f"Model confidence was too low ({prism_probability:.0%} for '{prism_verdict}') to make a firm call.",
            None,
        )

    # Rule (g): Code number check and model disagree -> unclear, show BOTH values.
    if prism_verdict == "written" and number_check.status == "mismatch":
        return (
            "unclear",
            (
                f"Conflict between Python number check (mismatch) and model ('written'). "
                f"Claim values: {number_check.claim_values} | Document values: {number_check.passage_values}."
            ),
            select_best_verified_line(claim_text, claim_numbers, selected_passage, page_full_text)
            if selected_passage
            else None,
        )
    if prism_verdict == "contradicted" and number_check.status == "match":
        return (
            "unclear",
            (
                f"Conflict between Python number check (match) and model ('contradicted'). "
                f"Claim values: {number_check.claim_values} | Document values: {number_check.passage_values}."
            ),
            select_best_verified_line(claim_text, claim_numbers, selected_passage, page_full_text)
            if selected_passage
            else None,
        )

    if prism_verdict == "not_found":
        return (
            "not_found",
            "This claim was not found in the uploaded pages. (Not found does not mean false.)",
            None,
        )

    if prism_verdict == "unclear":
        ev = (
            select_best_verified_line(claim_text, claim_numbers, selected_passage, page_full_text)
            if selected_passage
            else None
        )
        return (
            "unclear",
            "The uploaded text does not give a clear yes or no for this claim.",
            ev,
        )

    # Rule (f): `written` / `contradicted` MUST have a literal verified quote + page.
    if selected_passage is None:
        return (
            "unclear",
            "No supporting passage could be verified in the uploaded pages.",
            None,
        )
    evidence = select_best_verified_line(claim_text, claim_numbers, selected_passage, page_full_text)
    if evidence is None or not evidence.verified_in_document:
        return (
            "unclear",
            "Could not verify an exact matching line inside the parsed page text.",
            None,
        )

    if prism_verdict == "written":
        reason = f"Supported by Page {evidence.page_num}."
        if number_check.status == "match":
            reason += f" {number_check.note}"
    else:
        reason = f"Page {evidence.page_num} states something different from this claim."
        if number_check.status == "mismatch":
            reason += f" {number_check.note}"

    return prism_verdict, reason, evidence
