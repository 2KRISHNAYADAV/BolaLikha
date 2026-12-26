"""Phase 3 end-to-end claim verification pipeline.

Flow per claim:
1. Split document into passages (keeping page_num).
2. Retrieve top 3 passages using keywords + financial synonyms.
3. Run deterministic Python number comparison on the best-matching passage.
4. Ask Sarvam Prism (/v2/systemone) for calibrated verdict + passage index.
5. Re-run Python number check on Prism's selected passage (if different).
6. Apply strict Python safety gates:
   - Rule (h): low audio confidence or low Prism probability -> unclear
   - Rule (g): Python number check disagrees with Prism -> unclear (show both)
   - Rule (f): written/contradicted MUST carry verified exact line + page
7. Ask Sarvam 105B for calm English + Hindi follow-up questions.
"""

from app.core.evidence import apply_safety_gates
from app.core.languages import get_language_by_code
from app.core.numbers import compare_claim_and_passage
from app.core.passages import split_document_into_passages
from app.core.retrieval import retrieve_top_passages
from app.models.schemas import (
    Claim,
    ClaimSource,
    LanguageCode,
    NumberCheckSummary,
    ParsedDocument,
    ReportResponse,
    VerdictItem,
)
from app.sarvam.chat import SarvamChatClient
from app.sarvam.prism import SarvamPrismClient


def run_claim_check_pipeline(
    *,
    session_id: str,
    language: LanguageCode,
    audio_source: ClaimSource,
    audio_available: bool,
    claims: list[Claim],
    document: ParsedDocument,
    chat_client: SarvamChatClient,
    prism_client: SarvamPrismClient,
    audio_language_probability: float | None = None,
) -> ReportResponse:
    """Evaluate every confirmed claim using Python checks + Sarvam Prism."""
    passages = split_document_into_passages(document)
    page_texts = {p.page_num: p.full_text for p in document.pages}
    verdicts: list[VerdictItem] = []

    for claim in claims:
        top_passages = retrieve_top_passages(claim, passages, top_k=3)

        # Give Prism a preliminary deterministic number check from combined top passages.
        combined_text = "\n".join(p.text for p in top_passages)
        prelim_num_check: NumberCheckSummary = compare_claim_and_passage(
            claim.text_english,
            claim.numbers,
            combined_text,
        )

        decision = prism_client.decide_verdict(
            claim,
            top_passages,
            number_check=prelim_num_check if top_passages else None,
        )

        selected_passage = None
        if decision.selected_passage_index is not None and top_passages:
            selected_passage = top_passages[decision.selected_passage_index]
        elif top_passages and decision.verdict != "not_found":
            selected_passage = top_passages[0]

        # Final number check runs directly on the selected evidence passage.
        final_num_check = (
            compare_claim_and_passage(claim.text_english, claim.numbers, selected_passage.text)
            if selected_passage is not None
            else NumberCheckSummary(
                status="not_applicable",
                claim_values=[],
                passage_values=[],
                note="No matching passage found in uploaded pages.",
            )
        )

        page_text = page_texts.get(selected_passage.page_num, "") if selected_passage else ""
        final_verdict, reason, evidence = apply_safety_gates(
            prism_verdict=decision.verdict,
            prism_probability=decision.probability,
            selected_passage=selected_passage,
            page_full_text=page_text,
            claim_text=f"{claim.text_original} {claim.text_english}",
            claim_numbers=claim.numbers,
            number_check=final_num_check,
            audio_source=claim.source,
            audio_language_probability=audio_language_probability,
        )

        verdicts.append(
            VerdictItem(
                claim_id=claim.id,
                claim_text_original=claim.text_original,
                claim_text_english=claim.text_english,
                claim_type=claim.type,
                source=claim.source,
                audio_start=claim.audio_start,
                audio_end=claim.audio_end,
                verdict=final_verdict,
                reason=reason,
                evidence=evidence,
                top_passages=top_passages,
                confidence=decision.confidence,
                probability=decision.probability,
                number_check=final_num_check,
            )
        )

    focus = [
        {
            "claim_id": v.claim_id,
            "claim": v.claim_text_english,
            "verdict": v.verdict,
            "reason": v.reason,
        }
        for v in verdicts
        if v.verdict in {"contradicted", "not_found", "unclear"}
    ]
    lang_info = get_language_by_code(language)
    questions = (
        chat_client.generate_questions(
            focus,
            target_language_name=f"{lang_info.name_english} ({lang_info.name_native} native script)",
            target_language_bcp47=lang_info.bcp47,
            include_hindi_fallback=not lang_info.tts_supported,
        )
        if focus
        else []
    )

    return ReportResponse(
        session_id=session_id,
        language=language,
        audio_source=audio_source,
        audio_available=audio_available,
        document_pages=document.total_pages,
        verdicts=verdicts,
        questions=questions,
    )
