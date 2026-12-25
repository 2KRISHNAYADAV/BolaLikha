"""Orchestrates the Phase 2 end-to-end check pipeline.

Phase 2 uses:
- split_document_into_passages (with page numbers)
- retrieve_top_passages (keywords + financial synonyms -> top 3)
- Sarvam 105B baseline claim assessment + quote verification
- Sarvam 105B calm seller questions (English + Hindi)

Phase 3 upgrades the verdict step to Sarvam Prism (/v2/systemone) + plain Python
number comparison + conflict/low-probability -> unclear gating.
"""

from app.core.passages import split_document_into_passages
from app.core.retrieval import retrieve_top_passages
from app.models.schemas import (
    Claim,
    ClaimSource,
    LanguageCode,
    ParsedDocument,
    ReportResponse,
    VerdictItem,
)
from app.sarvam.chat import SarvamChatClient


def run_claim_check_pipeline(
    *,
    session_id: str,
    language: LanguageCode,
    audio_source: ClaimSource,
    audio_available: bool,
    claims: list[Claim],
    document: ParsedDocument,
    chat_client: SarvamChatClient,
) -> ReportResponse:
    """Evaluate every confirmed claim against the parsed document passages."""
    passages = split_document_into_passages(document)
    verdicts: list[VerdictItem] = []

    for claim in claims:
        top_passages = retrieve_top_passages(claim, passages, top_k=3)
        verdict_label, reason, evidence = chat_client.assess_claim_with_chat(
            claim, top_passages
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
                verdict=verdict_label,
                reason=reason,
                evidence=evidence,
                top_passages=top_passages,
            )
        )

    # Generate practical follow-up questions focused on red/amber/grey claims.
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
    questions = chat_client.generate_questions(focus) if focus else []

    return ReportResponse(
        session_id=session_id,
        language=language,
        audio_source=audio_source,
        audio_available=audio_available,
        document_pages=document.total_pages,
        verdicts=verdicts,
        questions=questions,
    )
