"""FastAPI routes for BolaLikha sessions, audio, document, claims, and report."""

from pathlib import Path
from typing import Any
import uuid

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from fastapi.responses import FileResponse, Response
from pydantic import BaseModel

from app.core.config import REPO_ROOT, Settings, get_settings
from app.core.db import SessionStore, validate_session_id
from app.core.freelook import build_free_look_letter
from app.core.languages import BY_BCP47, SUPPORTED_LANGUAGES, get_language_by_bcp47
from app.core.masking import mask_sensitive_text
from app.core.numbers import extract_quantities
from app.core.pipeline import run_claim_check_pipeline
from app.core.redflags import scan_policy_red_flags
from app.models.schemas import (
    Claim,
    ClaimSource,
    ClaimsResponse,
    ClaimsUpdateRequest,
    DictateResponse,
    LanguageCode,
    LetterRequest,
    LetterResponse,
    ParsedDocument,
    RedFlagsResponse,
    ReportResponse,
    SessionResponse,
    SpeakRequest,
    TranscriptResult,
    TranslateRequest,
    TranslateResponse,
    VerdictItem,
)
from app.sarvam.bulbul import BulbulTTSClient
from app.sarvam.chat import SarvamChatClient
from app.sarvam.dictate import SarvamDictateClient
from app.sarvam.doc_ai import DocumentAIClient
from app.sarvam.http import SarvamAPIError, SarvamHTTPClient
from app.sarvam.prism import SarvamPrismClient
from app.sarvam.saaras import ALLOWED_CONTENT_TYPES, SaarasClient
from app.sarvam.translate import SarvamTranslateClient

router = APIRouter(prefix="/api")

ALLOWED_DOC_EXTS = {".pdf", ".jpg", ".jpeg", ".png"}


class CreateSessionRequest(BaseModel):
    language: LanguageCode = "hi"
    permission_confirmed: bool = False


def get_store(settings: Settings = Depends(get_settings)) -> SessionStore:
    return SessionStore(settings.db_path, settings.uploads_dir)


def _make_sarvam_http(settings: Settings) -> SarvamHTTPClient:
    return SarvamHTTPClient(
        api_key=settings.require_api_key(),
        base_url=settings.sarvam_base_url,
        timeout_seconds=settings.sarvam_timeout_seconds,
        max_retries=settings.sarvam_max_retries,
        retry_base_seconds=settings.sarvam_retry_base_seconds,
    )


def _load_session_or_404(store: SessionStore, session_id: str) -> dict[str, Any]:
    try:
        session = store.get_session(session_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid session ID format.")
    if session is None:
        raise HTTPException(status_code=404, detail="Session not found.")
    return session


def _to_session_response(s: dict[str, Any]) -> SessionResponse:
    transcript = s.get("transcript") or {}
    document = s.get("document") or {}
    return SessionResponse(
        id=s["id"],
        language=s["language"],
        permission_confirmed=bool(s["permission_confirmed"]),
        has_audio=bool(s.get("audio_path") or transcript.get("transcript")),
        has_document=bool(document.get("pages")),
        audio_filename=s.get("audio_filename"),
        audio_source=s.get("audio_source", "recording"),
        transcript_text=transcript.get("transcript"),
        document_pages=int(document.get("total_pages", 0)),
        claims_count=len(s.get("claims") or []),
        checked=bool(s.get("report")),
    )


def _safe_filename(original: str, fallback: str) -> str:
    ext = Path(original or "").suffix.lower()
    return f"{fallback}_{uuid.uuid4().hex[:8]}{ext}"


@router.api_route("/health", methods=["GET", "HEAD"])
def health(
    settings: Settings = Depends(get_settings),
    store: SessionStore = Depends(get_store),
) -> dict[str, Any]:
    """Readiness check: confirms DB is reachable and API key is configured (never leaked)."""
    db_ok = True
    try:
        store.db_path.parent.mkdir(parents=True, exist_ok=True)
        with store._connect() as conn:
            conn.execute("SELECT 1")
    except Exception:
        db_ok = False
    key = settings.sarvam_api_key.strip()
    key_ready = bool(key and key != "your_sarvam_api_key_here")
    return {
        "status": "ok" if db_ok else "degraded",
        "service": "bolalikha",
        "db_ok": db_ok,
        "sarvam_key_configured": key_ready,
    }


@router.api_route("/sample/suraksha-plus.pdf", methods=["GET", "HEAD"])
def get_sample_pdf() -> FileResponse:
    """Serve the fictional 4-page Suraksha Plus policy PDF for 1-click demos."""
    sample_path = REPO_ROOT / "sample_data" / "suraksha_plus.pdf"
    if not sample_path.exists():
        raise HTTPException(status_code=404, detail="Sample PDF not found.")
    return FileResponse(
        path=str(sample_path),
        media_type="application/pdf",
        filename="suraksha_plus_fictional.pdf",
    )


@router.get("/languages")
def list_languages() -> list[dict[str, Any]]:
    """Return all 22 scheduled Indian languages + English (23 total)."""
    return [
        {
            "code": lang.code,
            "bcp47": lang.bcp47,
            "name_english": lang.name_english,
            "name_native": lang.name_native,
            "region": lang.region,
            "tts_supported": lang.tts_supported,
        }
        for lang in SUPPORTED_LANGUAGES
    ]


@router.post("/sessions", response_model=SessionResponse, status_code=201)
def create_session(
    payload: CreateSessionRequest | None = None,
    store: SessionStore = Depends(get_store),
) -> SessionResponse:
    req = payload or CreateSessionRequest()
    session = store.create_session(
        language=req.language,
        permission_confirmed=req.permission_confirmed,
    )
    return _to_session_response(session)


@router.get("/sessions/{session_id}", response_model=SessionResponse)
def get_session(session_id: str, store: SessionStore = Depends(get_store)) -> SessionResponse:
    return _to_session_response(_load_session_or_404(store, session_id))


@router.post("/sessions/{session_id}/audio", response_model=ClaimsResponse)
def upload_audio(
    session_id: str,
    file: UploadFile | None = File(default=None),
    memory_text: str | None = Form(default=None),
    source: ClaimSource = Form(default="recording"),
    permission_confirmed: bool = Form(default=False),
    use_batch: bool = Form(default=False),
    settings: Settings = Depends(get_settings),
    store: SessionStore = Depends(get_store),
) -> ClaimsResponse:
    session = _load_session_or_404(store, session_id)
    if source == "recording" and not (permission_confirmed or session["permission_confirmed"]):
        raise HTTPException(
            status_code=400,
            detail="Please confirm you have permission to use this recording.",
        )

    if file is None and not (memory_text and memory_text.strip()):
        raise HTTPException(
            status_code=400,
            detail="Upload an audio file or enter what you remember in memory_text.",
        )

    max_bytes = settings.max_upload_mb * 1024 * 1024
    audio_path: Path | None = None
    audio_filename: str | None = None

    try:
        with _make_sarvam_http(settings) as http:
            if file is not None:
                ext = Path(file.filename or "").suffix.lower()
                if ext not in ALLOWED_CONTENT_TYPES:
                    raise HTTPException(
                        status_code=400,
                        detail=f"Unsupported audio format '{ext}'. Use WAV, MP3, M4A, OGG, OPUS, or WebM.",
                    )
                raw_bytes = file.file.read()
                if not raw_bytes:
                    raise HTTPException(status_code=400, detail="Uploaded audio file is empty.")
                if len(raw_bytes) > max_bytes:
                    raise HTTPException(
                        status_code=413,
                        detail=f"Audio file exceeds {settings.max_upload_mb} MB limit.",
                    )
                folder = store.session_upload_dir(session_id)
                audio_filename = _safe_filename(file.filename or "audio.wav", "audio")
                audio_path = folder / audio_filename
                audio_path.write_bytes(raw_bytes)

                saaras = SaarasClient(
                    http,
                    model=settings.sarvam_stt_model,
                    mode=settings.sarvam_stt_mode,
                )
                lang_hint = "unknown"
                if use_batch:
                    transcript = saaras.transcribe_batch(audio_path, language_code=lang_hint)
                else:
                    try:
                        transcript = saaras.transcribe_sync(audio_path, language_code=lang_hint)
                    except SarvamAPIError as exc:
                        detail_low = (exc.detail or str(exc)).lower()
                        is_too_long = exc.status_code == 400 and (
                            "30 seconds" in detail_low
                            or "batch api" in detail_low
                            or "duration exceeds" in detail_low
                        )
                        if not is_too_long:
                            raise
                        # Automatically fall back to Batch API so users never hit a 30s error.
                        transcript = saaras.transcribe_batch(audio_path, language_code=lang_hint)
                transcript.transcript = mask_sensitive_text(transcript.transcript)
            else:
                cleaned = mask_sensitive_text((memory_text or "").strip())
                source = "memory"
                transcript = TranscriptResult(
                    transcript=cleaned,
                    language_code=session["language"],
                    language_probability=1.0,
                )

            chat = SarvamChatClient(http, model=settings.sarvam_chat_model)
            claims = chat.extract_claims(transcript, source=source)
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc))
    except SarvamAPIError as exc:
        raise HTTPException(status_code=502, detail=str(exc))

    store.update_session(
        session_id,
        permission_confirmed=bool(permission_confirmed or session["permission_confirmed"]),
        audio_path=str(audio_path) if audio_path else session.get("audio_path"),
        audio_filename=file.filename if file else None,
        audio_source=source,
        transcript=transcript.model_dump(),
        claims=[c.model_dump() for c in claims],
        report=None,
    )
    return ClaimsResponse(
        session_id=session_id,
        transcript_text=transcript.transcript,
        language_code=transcript.language_code,
        language_probability=transcript.language_probability,
        source=source,
        claims=claims,
    )


@router.get("/sessions/{session_id}/audio/stream")
def stream_session_audio(session_id: str, store: SessionStore = Depends(get_store)) -> FileResponse:
    """Stream the uploaded session audio so the UI can play claim segments."""
    session = _load_session_or_404(store, session_id)
    audio_path_str = session.get("audio_path")
    if not audio_path_str:
        raise HTTPException(status_code=404, detail="No audio file stored for this session.")
    audio_path = Path(audio_path_str)
    if not audio_path.exists():
        raise HTTPException(status_code=404, detail="Audio file is no longer available.")
    media_type = ALLOWED_CONTENT_TYPES.get(audio_path.suffix.lower(), "application/octet-stream")
    return FileResponse(path=str(audio_path), media_type=media_type)


@router.post("/sessions/{session_id}/document", response_model=SessionResponse)
def upload_document(
    session_id: str,
    files: list[UploadFile] = File(...),
    language: str = Form(default="en-IN"),
    settings: Settings = Depends(get_settings),
    store: SessionStore = Depends(get_store),
) -> SessionResponse:
    _load_session_or_404(store, session_id)
    if not files:
        raise HTTPException(status_code=400, detail="Upload at least one PDF, JPG, or PNG file.")
    if len(files) > settings.max_doc_pages:
        raise HTTPException(
            status_code=400,
            detail=f"Maximum {settings.max_doc_pages} pages/images allowed.",
        )

    max_bytes = settings.max_upload_mb * 1024 * 1024
    folder = store.session_upload_dir(session_id)
    saved_paths: list[Path] = []
    original_names: list[str] = []

    for idx, upload in enumerate(files, start=1):
        ext = Path(upload.filename or "").suffix.lower()
        if ext not in ALLOWED_DOC_EXTS:
            for p in saved_paths:
                p.unlink(missing_ok=True)
            raise HTTPException(
                status_code=400,
                detail=f"Unsupported document format '{ext}'. Use PDF, JPG, JPEG, or PNG.",
            )
        raw = upload.file.read()
        if not raw:
            for p in saved_paths:
                p.unlink(missing_ok=True)
            raise HTTPException(status_code=400, detail=f"Uploaded file '{upload.filename}' is empty.")
        if len(raw) > max_bytes:
            for p in saved_paths:
                p.unlink(missing_ok=True)
            raise HTTPException(
                status_code=413,
                detail=f"File '{upload.filename}' exceeds {settings.max_upload_mb} MB limit.",
            )
        dest = folder / _safe_filename(upload.filename or f"doc_{idx}{ext}", f"doc_{idx}")
        dest.write_bytes(raw)
        saved_paths.append(dest)
        original_names.append(upload.filename or dest.name)

    try:
        with _make_sarvam_http(settings) as http:
            doc_ai = DocumentAIClient(http)
            parsed = doc_ai.parse_files(saved_paths, language=language)
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc))
    except SarvamAPIError as exc:
        raise HTTPException(status_code=502, detail=str(exc))

    if parsed.total_pages > settings.max_doc_pages:
        raise HTTPException(
            status_code=400,
            detail=f"Document has {parsed.total_pages} pages; maximum allowed is {settings.max_doc_pages}.",
        )

    # Mask personal identifiers before persisting page text.
    for page in parsed.pages:
        page.full_text = mask_sensitive_text(page.full_text)
        for block in page.blocks:
            block.text = mask_sensitive_text(block.text)

    updated = store.update_session(
        session_id,
        document=parsed.model_dump(),
        doc_filenames=original_names,
        report=None,
    )
    return _to_session_response(updated)


@router.get("/sessions/{session_id}/claims", response_model=ClaimsResponse)
def get_claims(session_id: str, store: SessionStore = Depends(get_store)) -> ClaimsResponse:
    session = _load_session_or_404(store, session_id)
    transcript = session.get("transcript") or {}
    claims = [Claim.model_validate(c) for c in (session.get("claims") or [])]
    return ClaimsResponse(
        session_id=session_id,
        transcript_text=transcript.get("transcript"),
        language_code=transcript.get("language_code"),
        language_probability=transcript.get("language_probability"),
        source=session.get("audio_source", "recording"),
        claims=claims,
    )


@router.put("/sessions/{session_id}/claims", response_model=ClaimsResponse)
def update_claims(
    session_id: str,
    payload: ClaimsUpdateRequest,
    store: SessionStore = Depends(get_store),
) -> ClaimsResponse:
    session = _load_session_or_404(store, session_id)
    prev_by_id = {c["id"]: c for c in (session.get("claims") or []) if isinstance(c, dict) and "id" in c}
    cleaned: list[Claim] = []
    for c in payload.claims:
        cid = c.id.strip() or f"c_{uuid.uuid4().hex[:8]}"
        orig = mask_sensitive_text(c.text_original.strip())
        eng = mask_sensitive_text(c.text_english.strip() or orig)
        if not orig and not eng:
            continue
        # Re-extract numbers whenever the user edits claim text or adds a new claim
        # so stale numbers from before the edit never corrupt Python number checks.
        prev = prev_by_id.get(cid)
        text_changed = (
            prev is None
            or orig != prev.get("text_original", "")
            or eng != prev.get("text_english", "")
        )
        numbers = (
            list(dict.fromkeys(q.raw for q in extract_quantities(f"{orig} {eng}")))
            if text_changed or not c.numbers
            else c.numbers
        )
        cleaned.append(
            c.model_copy(
                update={
                    "id": cid,
                    "text_original": orig or eng,
                    "text_english": eng or orig,
                    "numbers": numbers,
                }
            )
        )

    store.update_session(
        session_id,
        claims=[c.model_dump() for c in cleaned],
        report=None,
    )
    transcript = session.get("transcript") or {}
    return ClaimsResponse(
        session_id=session_id,
        transcript_text=transcript.get("transcript"),
        language_code=transcript.get("language_code"),
        language_probability=transcript.get("language_probability"),
        source=session.get("audio_source", "recording"),
        claims=cleaned,
    )


@router.post("/sessions/{session_id}/check", response_model=ReportResponse)
def check_claims(
    session_id: str,
    settings: Settings = Depends(get_settings),
    store: SessionStore = Depends(get_store),
) -> ReportResponse:
    session = _load_session_or_404(store, session_id)
    raw_claims = session.get("claims") or []
    raw_doc = session.get("document")
    if not raw_claims:
        raise HTTPException(status_code=400, detail="Add or confirm at least one claim before checking.")
    if not raw_doc:
        raise HTTPException(status_code=400, detail="Upload a policy document before checking claims.")

    claims = [Claim.model_validate(c) for c in raw_claims]
    document = ParsedDocument.model_validate(raw_doc)
    transcript = session.get("transcript") or {}
    audio_prob = transcript.get("language_probability")

    try:
        with _make_sarvam_http(settings) as http:
            chat = SarvamChatClient(http, model=settings.sarvam_chat_model)
            prism = SarvamPrismClient(http, model=settings.sarvam_prism_model)
            report = run_claim_check_pipeline(
                session_id=session_id,
                language=session["language"],
                audio_source=session.get("audio_source", "recording"),
                audio_available=bool(session.get("audio_path")),
                claims=claims,
                document=document,
                chat_client=chat,
                prism_client=prism,
                audio_language_probability=float(audio_prob) if audio_prob is not None else None,
            )
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc))
    except SarvamAPIError as exc:
        raise HTTPException(status_code=502, detail=str(exc))

    store.update_session(session_id, report=report.model_dump())
    return report


@router.get("/sessions/{session_id}/report", response_model=ReportResponse)
def get_report(session_id: str, store: SessionStore = Depends(get_store)) -> ReportResponse:
    session = _load_session_or_404(store, session_id)
    raw_report = session.get("report")
    if not raw_report:
        raise HTTPException(status_code=404, detail="No report generated yet. Run /check first.")
    return ReportResponse.model_validate(raw_report)


@router.post("/sessions/{session_id}/speak")
def speak_text(
    session_id: str,
    payload: SpeakRequest,
    settings: Settings = Depends(get_settings),
    store: SessionStore = Depends(get_store),
) -> Response:
    _load_session_or_404(store, session_id)
    cleaned = mask_sensitive_text(payload.text.strip())
    if not cleaned:
        raise HTTPException(status_code=400, detail="Text to speak cannot be empty.")

    lang_info = get_language_by_bcp47(payload.language_code)
    # Use verified native voice when supported; fall back cleanly to hi-IN Bulbul v4-flash.
    tts_bcp47 = lang_info.bcp47 if lang_info.tts_supported else "hi-IN"
    try:
        with _make_sarvam_http(settings) as http:
            tts = BulbulTTSClient(
                http,
                model=lang_info.tts_model,
                speaker=lang_info.tts_speaker,
            )
            audio_bytes, media_type = tts.synthesize(
                cleaned,
                language_code=tts_bcp47,
            )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc))
    except SarvamAPIError as exc:
        raise HTTPException(status_code=502, detail=str(exc))

    return Response(content=audio_bytes, media_type=media_type)


@router.post("/sessions/{session_id}/translate", response_model=TranslateResponse)
def translate_text(
    session_id: str,
    payload: TranslateRequest,
    settings: Settings = Depends(get_settings),
    store: SessionStore = Depends(get_store),
) -> TranslateResponse:
    _load_session_or_404(store, session_id)
    cleaned = mask_sensitive_text(payload.text.strip())
    if not cleaned:
        raise HTTPException(status_code=400, detail="Text to translate cannot be empty.")

    target = payload.target_language_code.strip()
    source = payload.source_language_code.strip()
    if target not in BY_BCP47:
        raise HTTPException(status_code=400, detail=f"Unsupported target language '{target}'.")
    if source not in BY_BCP47:
        raise HTTPException(status_code=400, detail=f"Unsupported source language '{source}'.")

    try:
        with _make_sarvam_http(settings) as http:
            translator = SarvamTranslateClient(http, model=settings.sarvam_translate_model)
            translated, resolved_source = translator.translate(
                cleaned,
                target_language_code=target,
                source_language_code=source,
            )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc))
    except SarvamAPIError as exc:
        raise HTTPException(status_code=502, detail=str(exc))

    return TranslateResponse(
        translated_text=translated,
        source_language_code=resolved_source,
        target_language_code=target,
        model=settings.sarvam_translate_model,
    )


@router.post("/sessions/{session_id}/dictate", response_model=DictateResponse)
def dictate_memory(
    session_id: str,
    file: UploadFile = File(...),
    settings: Settings = Depends(get_settings),
    store: SessionStore = Depends(get_store),
) -> DictateResponse:
    """Turn a spoken recollection (<=30s) into clean claim text via Sarvam Dictate."""
    _load_session_or_404(store, session_id)
    ext = Path(file.filename or "").suffix.lower()
    if ext not in ALLOWED_CONTENT_TYPES:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported audio format '{ext}'. Use WAV, MP3, M4A, OGG, OPUS, or WebM.",
        )
    raw_bytes = file.file.read()
    if not raw_bytes:
        raise HTTPException(status_code=400, detail="Uploaded audio file is empty.")
    if len(raw_bytes) > min(settings.max_upload_mb * 1024 * 1024, 10_000_000):
        raise HTTPException(
            status_code=413,
            detail="Dictation clip exceeds 10 MB limit. Use Audio Studio for recordings up to 1 minute.",
        )

    folder = store.session_upload_dir(session_id)
    temp_path = folder / _safe_filename(file.filename or "memory.webm", "dictate")
    temp_path.write_bytes(raw_bytes)
    try:
        with _make_sarvam_http(settings) as http:
            dictate = SarvamDictateClient(http, model=settings.sarvam_dictate_model)
            result = dictate.dictate(temp_path)
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc))
    except SarvamAPIError as exc:
        detail_low = (exc.detail or str(exc)).lower()
        if exc.status_code == 400 and ("30 second" in detail_low or "duration" in detail_low or "too long" in detail_low):
            raise HTTPException(
                status_code=400,
                detail="Dictation clips can be up to 30 seconds. Keep it short or switch to Audio Studio (up to 1 minute).",
            )
        raise HTTPException(status_code=502, detail=str(exc))
    finally:
        # Remove short dictation clip right away — only edited text is kept.
        temp_path.unlink(missing_ok=True)

    return DictateResponse(
        text=mask_sensitive_text(result["text"]),
        transcript=mask_sensitive_text(result["transcript"]),
        language_code=result["language_code"],
        model=result["model"],
        corrections=result["corrections"],
    )


@router.get("/sessions/{session_id}/red-flags", response_model=RedFlagsResponse)
def get_red_flags(
    session_id: str,
    store: SessionStore = Depends(get_store),
) -> RedFlagsResponse:
    """Scan parsed document pages for 5 commonly missed clauses (deterministic, no extra API call)."""
    session = _load_session_or_404(store, session_id)
    raw_doc = session.get("document")
    if not raw_doc or not raw_doc.get("pages"):
        raise HTTPException(
            status_code=400,
            detail="Upload a policy document first to scan key clauses.",
        )
    doc = ParsedDocument.model_validate(raw_doc)
    return RedFlagsResponse(
        session_id=session_id,
        document_pages=doc.total_pages,
        items=scan_policy_red_flags(doc),
    )


@router.post("/sessions/{session_id}/letter", response_model=LetterResponse)
def draft_letter(
    session_id: str,
    payload: LetterRequest,
    store: SessionStore = Depends(get_store),
) -> LetterResponse:
    session = _load_session_or_404(store, session_id)
    raw_report = session.get("report") or {}
    verdicts = [VerdictItem.model_validate(v) for v in (raw_report.get("verdicts") or [])]
    try:
        return build_free_look_letter(payload, verdicts=verdicts)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@router.delete("/sessions/{session_id}")
def delete_session(session_id: str, store: SessionStore = Depends(get_store)) -> dict[str, Any]:
    try:
        sid = validate_session_id(session_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid session ID format.")
    deleted = store.delete_session(sid)
    if not deleted:
        raise HTTPException(status_code=404, detail="Session not found.")
    return {"deleted": True, "session_id": sid}
