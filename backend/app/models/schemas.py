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
LanguageCode = Literal["hi", "en"]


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
