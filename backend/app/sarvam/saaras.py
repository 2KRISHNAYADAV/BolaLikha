"""Saaras v4 Speech-to-Text client (sync <=30s and batch for longer/diarized audio).

Verified against docs.sarvam.ai:
- Sync endpoint: POST /speech-to-text (multipart/form-data, max 30 seconds).
  Uses model="saaras:v4", mode="codemix", timestamp_granularity="word".
- Batch API: /speech-to-text/job/v1 (create, upload-files, {job_id}/start,
  {job_id}/status, download-files). Speaker diarization is batch-only.
"""

from pathlib import Path
import time
from typing import Any

import httpx

from app.models.schemas import TranscriptResult, TranscriptSegment, TranscriptWord
from app.sarvam.http import SarvamAPIError, SarvamHTTPClient

ALLOWED_CONTENT_TYPES = {
    ".wav": "audio/wav",
    ".mp3": "audio/mpeg",
    ".m4a": "audio/mp4",
    ".mp4": "audio/mp4",
    ".ogg": "audio/ogg",
    ".opus": "audio/opus",
    ".webm": "audio/webm",
    ".aac": "audio/aac",
    ".flac": "audio/flac",
}


class SaarasClient:
    """Client for Sarvam Saaras speech-to-text APIs."""

    def __init__(
        self,
        http: SarvamHTTPClient,
        *,
        model: str = "saaras:v4",
        mode: str = "codemix",
    ) -> None:
        self.http = http
        self.model = model
        self.mode = mode

    def transcribe_sync(
        self,
        audio_path: Path,
        *,
        language_code: str = "unknown",
        timestamp_granularity: str = "word",
    ) -> TranscriptResult:
        """Transcribe audio <= 30 seconds using POST /speech-to-text."""
        if not audio_path.exists():
            raise FileNotFoundError(f"Audio file not found: {audio_path}")

        content_type = ALLOWED_CONTENT_TYPES.get(
            audio_path.suffix.lower(), "application/octet-stream"
        )
        form_data: dict[str, Any] = {
            "model": self.model,
            "mode": self.mode,
            "language_code": language_code,
            "timestamp_granularity": timestamp_granularity,
        }
        with audio_path.open("rb") as fh:
            response = self.http.request(
                "POST",
                "/speech-to-text",
                data=form_data,
                files={"file": (audio_path.name, fh, content_type)},
            )
        payload = response.json()
        return self._parse_payload(payload, used_batch=False)

    def transcribe_batch(
        self,
        audio_path: Path,
        *,
        language_code: str = "unknown",
        with_diarization: bool = True,
        num_speakers: int | None = 2,
        poll_interval_seconds: float = 2.0,
        max_wait_seconds: float = 300.0,
    ) -> TranscriptResult:
        """Transcribe longer audio (>30s) or separate speakers via Batch API."""
        if not audio_path.exists():
            raise FileNotFoundError(f"Audio file not found: {audio_path}")

        job_parameters: dict[str, Any] = {
            "model": self.model,
            "mode": self.mode,
            "language_code": language_code,
            "with_diarization": with_diarization,
            "with_timestamps": True,
        }
        if num_speakers is not None:
            job_parameters["num_speakers"] = num_speakers

        # 1. Create batch job
        init_resp = self.http.request(
            "POST",
            "/speech-to-text/job/v1",
            json={"job_parameters": job_parameters},
        )
        init_data = init_resp.json()
        job_id = init_data.get("job_id")
        if not job_id:
            raise SarvamAPIError(
                f"Batch STT job init missing job_id: {init_data}",
                endpoint="/speech-to-text/job/v1",
            )

        # 2. Request presigned upload URL and upload the audio file
        upload_resp = self.http.request(
            "POST",
            "/speech-to-text/job/v1/upload-files",
            json={"job_id": job_id, "files": [audio_path.name]},
        )
        upload_urls = upload_resp.json().get("upload_urls") or {}
        file_url_info = upload_urls.get(audio_path.name)
        file_url = (
            file_url_info.get("file_url")
            if isinstance(file_url_info, dict)
            else file_url_info
        )
        if not file_url:
            raise SarvamAPIError(
                f"Batch STT upload-files missing URL for {audio_path.name}: {upload_resp.text[:300]}",
                endpoint="/speech-to-text/job/v1/upload-files",
            )

        content_type = ALLOWED_CONTENT_TYPES.get(
            audio_path.suffix.lower(), "application/octet-stream"
        )
        put_headers = {"Content-Type": content_type}
        if "blob.core.windows.net" in file_url:
            put_headers["x-ms-blob-type"] = "BlockBlob"
        with audio_path.open("rb") as fh:
            put_resp = httpx.put(file_url, content=fh.read(), headers=put_headers, timeout=120.0)
        if put_resp.status_code >= 400:
            raise SarvamAPIError(
                f"Failed uploading audio to presigned URL ({put_resp.status_code})",
                status_code=put_resp.status_code,
                endpoint="presigned_upload",
            )

        # 3. Start job
        self.http.request("POST", f"/speech-to-text/job/v1/{job_id}/start")

        # 4. Poll until terminal state
        deadline = time.monotonic() + max_wait_seconds
        status_data: dict[str, Any] = {}
        while time.monotonic() < deadline:
            status_resp = self.http.request("GET", f"/speech-to-text/job/v1/{job_id}/status")
            status_data = status_resp.json()
            state = str(status_data.get("job_state", "")).lower()
            if state == "completed":
                break
            if state in {"failed", "cancelled", "rejected"}:
                raise SarvamAPIError(
                    f"Batch STT job {job_id} ended with state '{state}': {status_data}",
                    endpoint=f"/speech-to-text/job/v1/{job_id}/status",
                )
            time.sleep(poll_interval_seconds)
        else:
            raise SarvamAPIError(
                f"Batch STT job {job_id} timed out after {max_wait_seconds}s.",
                endpoint=f"/speech-to-text/job/v1/{job_id}/status",
            )

        # 5. Collect output filename(s) and download JSON result
        output_files = self._extract_output_filenames(status_data)
        if not output_files:
            raise SarvamAPIError(
                f"Batch STT job {job_id} completed without output filenames: {status_data}",
                endpoint=f"/speech-to-text/job/v1/{job_id}/status",
            )
        dl_resp = self.http.request(
            "POST",
            "/speech-to-text/job/v1/download-files",
            json={"job_id": job_id, "files": output_files},
        )
        dl_urls = dl_resp.json().get("download_urls") or {}
        first_info = dl_urls.get(output_files[0])
        dl_url = first_info.get("file_url") if isinstance(first_info, dict) else first_info
        if not dl_url:
            raise SarvamAPIError(
                f"Batch STT download-files missing URL for {output_files[0]}",
                endpoint="/speech-to-text/job/v1/download-files",
            )
        result_resp = httpx.get(dl_url, timeout=60.0)
        if result_resp.status_code >= 400:
            raise SarvamAPIError(
                f"Failed downloading batch STT result ({result_resp.status_code})",
                status_code=result_resp.status_code,
                endpoint="presigned_download",
            )
        return self._parse_payload(result_resp.json(), used_batch=True)

    @staticmethod
    def _extract_output_filenames(status_data: dict[str, Any]) -> list[str]:
        names: list[str] = []
        for entry in status_data.get("job_details") or []:
            outputs = entry.get("outputs") or []
            for out in outputs:
                fname = out.get("file_name") if isinstance(out, dict) else None
                if fname:
                    names.append(fname)
        return names

    @staticmethod
    def _parse_payload(payload: dict[str, Any], *, used_batch: bool) -> TranscriptResult:
        words: list[TranscriptWord] = []
        for item in payload.get("words") or []:
            if isinstance(item, dict) and "text" in item:
                words.append(
                    TranscriptWord(
                        text=str(item["text"]),
                        start=float(item.get("start", 0.0)),
                        end=float(item.get("end", 0.0)),
                    )
                )

        segments: list[TranscriptSegment] = []
        diarized = payload.get("diarized_transcript") or {}
        for entry in diarized.get("entries") or []:
            segments.append(
                TranscriptSegment(
                    text=str(entry.get("transcript", "")),
                    start=float(entry.get("start_time_seconds", 0.0)),
                    end=float(entry.get("end_time_seconds", 0.0)),
                    speaker_id=str(entry["speaker_id"]) if entry.get("speaker_id") is not None else None,
                )
            )

        if not segments:
            for seg in payload.get("segments") or []:
                if isinstance(seg, dict):
                    segments.append(
                        TranscriptSegment(
                            text=str(seg.get("text", "")),
                            start=float(seg.get("start", 0.0)),
                            end=float(seg.get("end", 0.0)),
                        )
                    )

        # Fallback for legacy parallel-array `timestamps` shape if returned.
        legacy_ts = payload.get("timestamps") or {}
        if not words and isinstance(legacy_ts, dict):
            w_list = legacy_ts.get("words") or []
            starts = legacy_ts.get("start_time_seconds") or []
            ends = legacy_ts.get("end_time_seconds") or []
            for w_text, s_val, e_val in zip(w_list, starts, ends):
                words.append(
                    TranscriptWord(text=str(w_text), start=float(s_val), end=float(e_val))
                )

        return TranscriptResult(
            request_id=payload.get("request_id"),
            transcript=str(payload.get("transcript", "")).strip(),
            language_code=payload.get("language_code"),
            language_probability=(
                float(payload["language_probability"])
                if payload.get("language_probability") is not None
                else None
            ),
            words=words,
            segments=segments,
            used_batch=used_batch,
        )
