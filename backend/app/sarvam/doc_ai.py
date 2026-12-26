"""Sarvam Document AI Parse client.

Docs mismatch note: the legacy /doc-digitization/job/v1 API is deprecated and
/doc-ai/v1/job/digitise does not exist. The current endpoint documented at
docs.sarvam.ai is POST /doc-ai/v1/job/parse (status/results still report
pipeline/type = "digitise").

Flow:
1. POST /doc-ai/v1/job/parse (multipart form-data, repeatable `file` field)
2. GET  /doc-ai/v1/job/{job_id}/status (respects Retry-After until terminal)
3. GET  /doc-ai/v1/job/{job_id}/results (structured per-page layout blocks)
"""

from collections.abc import Sequence
from pathlib import Path
import time
from typing import Any

from app.models.schemas import DocumentBlock, DocumentPage, ParsedDocument
from app.sarvam.http import SarvamAPIError, SarvamHTTPClient

DOC_CONTENT_TYPES = {
    ".pdf": "application/pdf",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
}

TERMINAL_STATUSES = {"completed", "partially_completed", "failed", "rejected"}


class DocumentAIClient:
    """Client for Sarvam Document AI Parse (/doc-ai/v1/job/parse)."""

    def __init__(self, http: SarvamHTTPClient) -> None:
        self.http = http

    def parse_files(
        self,
        file_paths: Sequence[Path],
        *,
        language: str = "en-IN",
        output_format: str = "md",
        content_type: str = "printed",
        digital_text: bool = True,
        poll_interval_seconds: float = 2.0,
        max_wait_seconds: float = 360.0,
    ) -> ParsedDocument:
        """Submit PDF/images, poll to completion, and return normalized pages."""
        if not file_paths:
            raise ValueError("At least one document file is required.")

        job_id = self.submit_parse_job(
            file_paths,
            language=language,
            output_format=output_format,
            content_type=content_type,
            digital_text=digital_text,
        )
        status_payload = self.wait_for_job(
            job_id,
            poll_interval_seconds=poll_interval_seconds,
            max_wait_seconds=max_wait_seconds,
        )
        final_status = str(status_payload.get("status", "")).lower()
        if final_status in {"failed", "rejected"}:
            raise SarvamAPIError(
                f"Document AI job {job_id} ended with status '{final_status}': {status_payload}",
                endpoint=f"/doc-ai/v1/job/{job_id}/status",
            )

        results_payload = self.get_results(job_id)
        return self.normalize_results(job_id, final_status, results_payload)

    def submit_parse_job(
        self,
        file_paths: Sequence[Path],
        *,
        language: str = "en-IN",
        output_format: str = "md",
        content_type: str = "printed",
        digital_text: bool = True,
    ) -> str:
        """Submit one or more files to POST /doc-ai/v1/job/parse."""
        open_handles = []
        try:
            multipart_files = []
            for path in file_paths:
                if not path.exists():
                    raise FileNotFoundError(f"Document file not found: {path}")
                fh = path.open("rb")
                open_handles.append(fh)
                mime = DOC_CONTENT_TYPES.get(path.suffix.lower(), "application/octet-stream")
                multipart_files.append(("file", (path.name, fh, mime)))

            form_data: dict[str, str] = {
                "language": language,
                "output_format": output_format,
                "content_type": content_type,
                "digital_text": "true" if digital_text else "false",
            }
            response = self.http.request(
                "POST",
                "/doc-ai/v1/job/parse",
                data=form_data,
                files=multipart_files,
            )
        finally:
            for fh in open_handles:
                fh.close()

        payload = response.json()
        job_id = payload.get("job_id")
        if not job_id:
            raise SarvamAPIError(
                f"Document AI parse response missing job_id: {payload}",
                endpoint="/doc-ai/v1/job/parse",
            )
        return str(job_id)

    def wait_for_job(
        self,
        job_id: str,
        *,
        poll_interval_seconds: float = 2.0,
        max_wait_seconds: float = 360.0,
    ) -> dict[str, Any]:
        """Poll GET /doc-ai/v1/job/{job_id}/status until a terminal state."""
        deadline = time.monotonic() + max_wait_seconds
        while time.monotonic() < deadline:
            response = self.http.request("GET", f"/doc-ai/v1/job/{job_id}/status")
            payload = response.json()
            status = str(payload.get("status", "")).lower()
            if status in TERMINAL_STATUSES:
                return payload

            wait_s = poll_interval_seconds
            retry_after = response.headers.get("Retry-After")
            if retry_after:
                try:
                    wait_s = max(1.0, min(float(retry_after), 15.0))
                except ValueError:
                    pass
            time.sleep(wait_s)

        raise SarvamAPIError(
            f"Document AI job {job_id} timed out after {max_wait_seconds}s.",
            endpoint=f"/doc-ai/v1/job/{job_id}/status",
        )

    def get_results(self, job_id: str) -> dict[str, Any]:
        """Fetch structured JSON results from GET /doc-ai/v1/job/{job_id}/results."""
        response = self.http.request("GET", f"/doc-ai/v1/job/{job_id}/results")
        return response.json()

    @staticmethod
    def normalize_results(
        job_id: str, status: str, payload: dict[str, Any]
    ) -> ParsedDocument:
        """Convert Document AI /results payload into flat 1-indexed pages.

        Handles both page_num and page_number keys because doc snippets varied;
        we keep page numbers continuous across multiple uploaded photo files.
        """
        pages: list[DocumentPage] = []
        running_page = 0

        for doc in payload.get("documents") or []:
            doc_pages = doc.get("pages") or []
            for p in doc_pages:
                running_page += 1
                raw_num = p.get("page_num")
                if raw_num is None:
                    raw_num = p.get("page_number")
                # For multi-image uploads each image has page_num=1; keep sequential index.
                page_num = running_page if len(payload.get("documents") or []) > 1 else int(raw_num or running_page)

                blocks: list[DocumentBlock] = []
                for b in p.get("blocks") or []:
                    text = str(b.get("text") or b.get("content") or "").strip()
                    if not text:
                        continue
                    blocks.append(
                        DocumentBlock(
                            block_id=str(b["block_id"]) if b.get("block_id") is not None else None,
                            text=text,
                            layout_tag=str(b["layout_tag"]) if b.get("layout_tag") is not None else None,
                            reading_order=int(b["reading_order"]) if b.get("reading_order") is not None else None,
                        )
                    )

                blocks.sort(key=lambda blk: blk.reading_order if blk.reading_order is not None else 10_000)
                full_text = "\n".join(blk.text for blk in blocks)
                pages.append(DocumentPage(page_num=page_num, blocks=blocks, full_text=full_text))

        return ParsedDocument(
            job_id=job_id,
            status=status,
            total_pages=len(pages),
            pages=pages,
        )
