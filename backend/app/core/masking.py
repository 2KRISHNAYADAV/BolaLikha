"""Privacy masking for ID, account, PAN, email, and phone numbers.

Why careful regexes matter: we must mask personal identifiers without
corrupting policy numbers we need to check (like Rs 5,00,000, 5 years, or 7.5%).
"""

import re

# PAN: 5 uppercase letters, 4 digits, 1 uppercase letter (e.g. ABCDE1234F)
_PAN_RE = re.compile(r"\b[A-Z]{5}\d{4}[A-Z]\b")

# Email addresses
_EMAIL_RE = re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b")

# Aadhaar-style 12-digit ID (optionally grouped as 4-4-4 with space or hyphen)
_AADHAAR_RE = re.compile(r"(?<!\d)(?:\d{4}[\s-]\d{4}[\s-]\d{4}|\d{12})(?!\d)")

# Indian mobile number: optional +91 / 91 / 0 prefix followed by 10 digits starting 6-9.
# Negative lookbehind avoids touching currency strings like "Rs 9000000000".
_PHONE_RE = re.compile(
    r"(?<!\d)(?:(?:\+91[\s-]?|91[\s-]|0))?([6-9]\d{4}[\s-]?\d{5})(?!\d)"
)

# Long bank/policy account numbers: 11 to 18 contiguous digits (not preceded by currency)
_ACCOUNT_RE = re.compile(r"(?<!\d)\d{11,18}(?!\d)")

_CURRENCY_PREFIX_RE = re.compile(r"(?:₹|rs\.?|inr)\s*$", re.IGNORECASE)


def _is_currency_context(text: str, start: int) -> bool:
    prefix = text[max(0, start - 6) : start]
    return bool(_CURRENCY_PREFIX_RE.search(prefix))


def mask_sensitive_text(text: str) -> str:
    """Mask email, PAN, Aadhaar/ID, account, and phone numbers in text."""
    if not text:
        return text

    out = _EMAIL_RE.sub("[EMAIL]", text)
    out = _PAN_RE.sub("[PAN]", out)

    def _replace_aadhaar(match: re.Match[str]) -> str:
        if _is_currency_context(out, match.start()):
            return match.group(0)
        return "[ID_NUMBER]"

    out = _AADHAAR_RE.sub(_replace_aadhaar, out)

    def _replace_account(match: re.Match[str]) -> str:
        if _is_currency_context(out, match.start()):
            return match.group(0)
        return "[ACCOUNT]"

    out = _ACCOUNT_RE.sub(_replace_account, out)

    def _replace_phone(match: re.Match[str]) -> str:
        if _is_currency_context(out, match.start()):
            return match.group(0)
        digits = re.sub(r"\D", "", match.group(1))
        # Avoid masking round hypothetical amounts like 6000000000 if ever typed.
        if len(set(digits)) <= 2:
            return match.group(0)
        return "[PHONE]"

    out = _PHONE_RE.sub(_replace_phone, out)
    return out
