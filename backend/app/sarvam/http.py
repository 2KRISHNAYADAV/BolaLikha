"""Shared HTTP helper for all Sarvam AI REST API calls.

Handles authentication headers, request timeouts, retries with exponential
backoff for HTTP 429 and transient 5xx/network errors, and clear error messages.
Never logs or exposes the API key.
"""

from collections.abc import Callable
import random
import time
from typing import Any

import httpx


class SarvamAPIError(RuntimeError):
    """Clear, structured error raised when a Sarvam API call fails."""

    def __init__(
        self,
        message: str,
        *,
        status_code: int | None = None,
        endpoint: str | None = None,
        detail: str | None = None,
    ) -> None:
        self.status_code = status_code
        self.endpoint = endpoint
        self.detail = detail
        super().__init__(message)


RETRYABLE_STATUS_CODES = {429, 500, 502, 503, 504}


def _parse_retry_after(header_value: str | None) -> float | None:
    if not header_value:
        return None
    try:
        seconds = float(header_value.strip())
        return max(0.0, min(seconds, 30.0))
    except ValueError:
        return None


class SarvamHTTPClient:
    """Thin wrapper around httpx.Client with retry/backoff and safe errors."""

    def __init__(
        self,
        *,
        api_key: str,
        base_url: str = "https://api.sarvam.ai",
        timeout_seconds: float = 60.0,
        max_retries: int = 3,
        retry_base_seconds: float = 1.0,
        transport: httpx.BaseTransport | None = None,
        sleep_fn: Callable[[float], None] = time.sleep,
    ) -> None:
        if not api_key or not api_key.strip():
            raise SarvamAPIError("SARVAM_API_KEY is missing. Set it in .env.")
        self._api_key = api_key.strip()
        self.base_url = base_url.rstrip("/")
        self.max_retries = max_retries
        self.retry_base_seconds = retry_base_seconds
        self._sleep = sleep_fn
        self._client = httpx.Client(
            base_url=self.base_url,
            timeout=httpx.Timeout(timeout_seconds),
            headers={"api-subscription-key": self._api_key},
            transport=transport,
        )

    def close(self) -> None:
        self._client.close()

    def __enter__(self) -> "SarvamHTTPClient":
        return self

    def __exit__(self, *_: object) -> None:
        self.close()

    def _backoff_seconds(self, attempt: int, retry_after: float | None = None) -> float:
        if retry_after is not None:
            return retry_after
        base = self.retry_base_seconds * (2**attempt)
        return base + random.uniform(0.0, 0.25 * base)

    def request(
        self,
        method: str,
        path: str,
        *,
        json: Any = None,
        data: dict[str, Any] | None = None,
        files: Any = None,
        params: dict[str, Any] | None = None,
        headers: dict[str, str] | None = None,
    ) -> httpx.Response:
        """Send an HTTP request with retry/backoff on 429 and transient errors."""
        last_error: SarvamAPIError | None = None

        for attempt in range(self.max_retries + 1):
            try:
                response = self._client.request(
                    method,
                    path,
                    json=json,
                    data=data,
                    files=files,
                    params=params,
                    headers=headers,
                )
            except httpx.TimeoutException as exc:
                last_error = SarvamAPIError(
                    f"Sarvam API timed out on {method} {path}: {exc}",
                    endpoint=path,
                )
                if attempt < self.max_retries:
                    self._sleep(self._backoff_seconds(attempt))
                    continue
                raise last_error from exc
            except httpx.RequestError as exc:
                last_error = SarvamAPIError(
                    f"Network error calling Sarvam API {method} {path}: {exc}",
                    endpoint=path,
                )
                if attempt < self.max_retries:
                    self._sleep(self._backoff_seconds(attempt))
                    continue
                raise last_error from exc

            if response.status_code < 400:
                return response

            detail = self._safe_error_detail(response)
            if response.status_code in RETRYABLE_STATUS_CODES and attempt < self.max_retries:
                retry_after = _parse_retry_after(response.headers.get("Retry-After"))
                self._sleep(self._backoff_seconds(attempt, retry_after))
                continue

            if response.status_code == 401 or response.status_code == 403:
                msg = f"Sarvam API auth failed ({response.status_code}) on {path}. Check SARVAM_API_KEY."
            elif response.status_code == 429:
                msg = f"Sarvam API rate limit (429) exceeded on {path} after {self.max_retries + 1} attempts."
            else:
                msg = f"Sarvam API error ({response.status_code}) on {method} {path}: {detail}"

            raise SarvamAPIError(
                msg,
                status_code=response.status_code,
                endpoint=path,
                detail=detail,
            )

        assert last_error is not None
        raise last_error

    @staticmethod
    def _safe_error_detail(response: httpx.Response) -> str:
        """Extract a short, readable error snippet from the response body."""
        text = response.text.strip()
        if not text:
            return response.reason_phrase or "Empty error response"
        return text[:400]
