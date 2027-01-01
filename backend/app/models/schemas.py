"""Pydantic data models shared across backend routes, pipeline, and scripts."""

from typing import Literal

from pydantic import BaseModel, Field

ClaimType = Literal[
    "returns",
    "lock_in",
    "premium_term",
    "withdrawal",
    "charges",
    "compulsory",
    "other",
]
ClaimSource = Literal["recording", "memory"]
VerdictLabel = Literal["written", "contradicted", "not_found", "unclear"]
LanguageCode = Literal[
    "hi", "en", "ta", "te", "kn", "ml", "bn", "od", "mr", "gu", "pa",
    "as", "mni", "brx", "ne", "ur", "ks", "doi", "kok", "mai", "sat", "sd", "sa",
]

DISCLAIMER_TEXT = "This is an information aid, not legal or financial advice."


class Claim(BaseModel):
    """A single factual promise extracted from audio or user recollection."""

    id: str
    text_original: str
    text_english: str
    type: ClaimType = "other"
    numbers: list[str] = Field(default_factory=list)
    audio_start: float | None = None
    audio_end: float | None = None
    source: ClaimSource = "recording"


class TranscriptWord(BaseModel):
    """Word-level timestamp returned by Saaras v4."""

    text: str
    start: float
    end: float


class TranscriptSegment(BaseModel):
    """Speaker or chunk-level segment from Saaras sync or batch API."""

    text: str
    start: float
    end: float
    speaker_id: str | None = None


class TranscriptResult(BaseModel):
    """Normalized transcription output from Saaras (sync or batch)."""

    request_id: str | None = None
    transcript: str
    language_code: str | None = None
    language_probability: float | None = None
    words: list[TranscriptWord] = Field(default_factory=list)
    segments: list[TranscriptSegment] = Field(default_factory=list)
    used_batch: bool = False


class DocumentBlock(BaseModel):
    """A layout block extracted from one page by Sarvam Document AI."""

    block_id: str | None = None
    text: str
    layout_tag: str | None = None
    reading_order: int | None = None


class DocumentPage(BaseModel):
    """Parsed content of a single document page (1-indexed)."""

    page_num: int
    blocks: list[DocumentBlock] = Field(default_factory=list)
    full_text: str = ""


class ParsedDocument(BaseModel):
    """Normalized Document AI parse output across one or more files."""

    job_id: str
    status: str
    total_pages: int
    pages: list[DocumentPage] = Field(default_factory=list)


class Passage(BaseModel):
    """A searchable chunk of document text linked to a 1-indexed page number."""

    id: str
    page_num: int
    text: str
    layout_tag: str | None = None
    score: float = 0.0


class Evidence(BaseModel):
    """Exact quote and page number backing a verdict."""

    quote: str
    page_num: int
    verified_in_document: bool = False


class NumberCheckSummary(BaseModel):
    """Result of deterministic Python comparison of amounts, years, and %."""

    status: Literal["match", "mismatch", "inconclusive", "not_applicable"]
    claim_values: list[str] = Field(default_factory=list)
    passage_values: list[str] = Field(default_factory=list)
    note: str = ""


class VerdictItem(BaseModel):
    """Final checked verdict for one claim with evidence and passages."""

    claim_id: str
    claim_text_original: str
    claim_text_english: str
    claim_type: ClaimType
    source: ClaimSource
    audio_start: float | None = None
    audio_end: float | None = None
    verdict: VerdictLabel
    reason: str
    evidence: Evidence | None = None
    top_passages: list[Passage] = Field(default_factory=list)
    confidence: float | None = None
    probability: float | None = None
    number_check: NumberCheckSummary | None = None


class SellerQuestion(BaseModel):
    """A calm, practical question to ask the seller."""

    question_english: str
    question_hindi: str = ""
    question_local: str = ""
    language_code: str = "hi-IN"
    related_claim_id: str | None = None


class SessionResponse(BaseModel):
    """Current state summary of a user session."""

    id: str
    language: LanguageCode
    permission_confirmed: bool
    has_audio: bool
    has_document: bool
    audio_filename: str | None = None
    audio_source: ClaimSource = "recording"
    transcript_text: str | None = None
    document_pages: int = 0
    claims_count: int = 0
    checked: bool = False


class ClaimsResponse(BaseModel):
    """Extracted or user-edited claims for a session."""

    session_id: str
    transcript_text: str | None = None
    language_code: str | None = None
    language_probability: float | None = None
    source: ClaimSource = "recording"
    claims: list[Claim] = Field(default_factory=list)


class ClaimsUpdateRequest(BaseModel):
    """Payload to confirm/edit/delete/add claims."""

    claims: list[Claim]


class ReportResponse(BaseModel):
    """Complete evidence report returned by GET /api/sessions/{id}/report."""

    session_id: str
    disclaimer: str = DISCLAIMER_TEXT
    language: LanguageCode
    audio_source: ClaimSource
    audio_available: bool
    document_pages: int
    verdicts: list[VerdictItem] = Field(default_factory=list)
    questions: list[SellerQuestion] = Field(default_factory=list)


class SpeakRequest(BaseModel):
    """Request body for POST /api/sessions/{id}/speak."""

    text: str = Field(min_length=1, max_length=2500)
    language_code: str = "hi-IN"


class TranslateRequest(BaseModel):
    """Request body for POST /api/sessions/{id}/translate."""

    text: str = Field(min_length=1, max_length=2000)
    target_language_code: str = "hi-IN"
    source_language_code: str = "en-IN"


class TranslateResponse(BaseModel):
    """Translated helper text (never replaces the original verified quote)."""

    translated_text: str
    source_language_code: str
    target_language_code: str
    model: str = "sarvam-translate:v1"


class DictateCorrection(BaseModel):
    """One phonetic vocabulary fix returned by Sarvam Dictate."""

    heard: str
    wrote: str
    source: str = "vocabulary"


class DictateResponse(BaseModel):
    """Cleaned spoken recollection from POST /api/sessions/{id}/dictate."""

    text: str
    transcript: str
    language_code: str
    model: str
    corrections: list[DictateCorrection] = Field(default_factory=list)


class LetterRequest(BaseModel):
    """Request body for POST /api/sessions/{id}/letter."""

    policy_type: Literal["life", "health"]
    document_received_date: str
    policyholder_name: str = ""
    policy_number: str = ""
    insurer_name: str = ""
    reason: str = ""


class LetterResponse(BaseModel):
    """Calculated 30-day free-look deadline and draft cancellation letter."""

    document_received_date: str
    free_look_deadline: str
    days_remaining: int
    within_window: bool
    letter_text: str
    disclaimer: str = DISCLAIMER_TEXT


class RedFlagItem(BaseModel):
    """One deterministic 'Before You Sign' key clause check from parsed pages."""

    id: str
    title_en: str
    title_hi: str
    found: bool
    page_num: int | None = None
    quote: str | None = None


class RedFlagsResponse(BaseModel):
    """5-point policy trap scan returned by GET /api/sessions/{id}/red-flags."""

    session_id: str
    document_pages: int
    items: list[RedFlagItem] = Field(default_factory=list)
    disclaimer: str = DISCLAIMER_TEXT
