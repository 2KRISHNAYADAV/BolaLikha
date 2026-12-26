"""Plain Python extraction and comparison of amounts, years, days, and percentages.

Why Python instead of the LLM: financial arithmetic and unit normalization
(e.g. 1 lakh = 100,000, 12 months = 1 year, 'NO guaranteed 12%' != '12%') must
be deterministic, auditable, and explainable line by line.
"""

from dataclasses import dataclass
import re

from app.models.schemas import NumberCheckSummary

_HTML_TAG_RE = re.compile(r"<[^>]+>")

# Ordered patterns extract typed numeric quantities without confusing calendar years.
_PERCENT_RE = re.compile(
    r"(?<!\w)(\d+(?:,\d{3})*(?:\.\d+)?)\s*(?:%|percent|per\s*cent|pratishat|प्रतिशत)",
    re.IGNORECASE,
)
_DURATION_YEAR_RE = re.compile(
    r"(?<!\w)(\d+(?:\.\d+)?)\s*[-\s]?(?:(?:completed|policy|full|consecutive|more)\s+){0,2}(?:years?|yrs?|saal|sal|varsh|साल|वर्ष)(?!\w)",
    re.IGNORECASE,
)
_DURATION_MONTH_RE = re.compile(
    r"(?<!\w)(\d+(?:\.\d+)?)\s*[-\s]?(?:months?|mahine|mahina|maah|महीने|महीना|माह)(?!\w)",
    re.IGNORECASE,
)
_DURATION_DAY_RE = re.compile(
    r"(?<!\w)(\d+(?:\.\d+)?)\s*[-\s]?(?:days?|din|दिन)(?!\w)",
    re.IGNORECASE,
)
_AMOUNT_UNIT_RE = re.compile(
    r"(?:(?:₹|rs\.?|inr)\s*)?(\d+(?:,\d{2,3})*(?:\.\d+)?)\s*(crores?|cr\.?|lakhs?|lacs?|thousand|hazaar|hazar|करोड़|लाख|हज़ार|हजार|k)(?![A-Za-z0-9_])",
    re.IGNORECASE,
)
_CURRENCY_RE = re.compile(
    r"(?:₹|rs\.?|inr)\s*(\d+(?:,\d{2,3})*(?:\.\d+)?)(?!\s*(?:crores?|cr\.?|lakhs?|lacs?|thousand|hazaar|hazar|k|%|\w*year|\w*saal|\w*month|\w*day))",
    re.IGNORECASE,
)

# Negation markers appearing right before a number/statement in policy clauses.
_NEGATION_RE = re.compile(
    r"\b(?:no|not|never|zero|without|neither|nor|none|nahi|nahin)\b",
    re.IGNORECASE,
)
_ZERO_CHARGE_CLAIM_RE = re.compile(
    r"\b(?:zero|no|nil|free|0%?)\s+(?:surrender\s+|exit\s+|withdrawal\s+|processing\s+|hidden\s+)?(?:charges?|fees?|penalty|deductions?)\b"
    r"|\bbina\s+(?:koi\s+)?charge\b|\bkoi\s+charge\s+nahi\b",
    re.IGNORECASE,
)
_FULL_MONEY_RE = re.compile(
    r"\b(?:full\s+(?:money|amount|refund|withdrawal)|poora\s+paisa|100%\s*(?:money|back|refund))\b",
    re.IGNORECASE,
)
_ZERO_PAYOUT_PASSAGE_RE = re.compile(
    r"\b(?:0%|zero\s+surrender\s+value|100%\s*forfeited|no\s+surrender\s+value)\b",
    re.IGNORECASE,
)
_NONZERO_CHARGE_PASSAGE_RE = re.compile(
    r"\b(?:surrender\s+charge|penalty|forfeited|loss\s+of\s+premiums|processing\s+fee|charge\s*:?\s*rs\.?\s*[1-9])",
    re.IGNORECASE,
)

_UNIT_MULT = {
    "crore": 10_000_000.0,
    "crores": 10_000_000.0,
    "cr": 10_000_000.0,
    "cr.": 10_000_000.0,
    "lakh": 100_000.0,
    "lakhs": 100_000.0,
    "lac": 100_000.0,
    "lacs": 100_000.0,
    "thousand": 1_000.0,
    "hazaar": 1_000.0,
    "hazar": 1_000.0,
    "करोड़": 10_000_000.0,
    "लाख": 100_000.0,
    "हज़ार": 1_000.0,
    "हजार": 1_000.0,
    "k": 1_000.0,
}


@dataclass(frozen=True)
class Quantity:
    kind: str  # "percent" | "years" | "days" | "amount"
    value: float
    raw: str
    negated: bool = False


def _clean_text(text: str) -> str:
    no_html = _HTML_TAG_RE.sub(" ", text)
    cleaned = re.sub(r"\s+", " ", no_html.replace("\u20b9", "Rs. ")).strip()
    # Normalize "p.a." so sentence splitting doesn't break right before "is NON-guaranteed".
    return re.sub(r"\bp\.\s*a\.", "per annum", cleaned, flags=re.IGNORECASE)


_TRAILING_NON_GUARANTEED_RE = re.compile(
    r"\b(?:is|are)\s+(?:non[-\s]?guaranteed|not\s+guaranteed)\b",
    re.IGNORECASE,
)


def _is_negated(text: str, start: int, end: int | None = None) -> bool:
    # Look back up to 48 characters within the same sentence/clause.
    window = text[max(0, start - 48) : start]
    for sep in (".", ";", "?", "!"):
        if sep in window:
            window = window.rsplit(sep, 1)[-1]
    if _NEGATION_RE.search(window):
        return True
    # Also catch trailing clauses like "Rs. 3,85,000 at 8% p.a. is NON-guaranteed".
    if end is not None:
        after = text[end : end + 45]
        for sep in (".", ";", "?", "!"):
            if sep in after:
                after = after.split(sep, 1)[0]
        if _TRAILING_NON_GUARANTEED_RE.search(after):
            return True
    return False


def extract_quantities(text: str) -> list[Quantity]:
    """Extract normalized numeric quantities with simple clause-level negation."""
    cleaned = _clean_text(text)
    if not cleaned:
        return []

    found: list[Quantity] = []
    seen_spans: list[tuple[int, int]] = []

    def _overlaps(span: tuple[int, int]) -> bool:
        return any(not (span[1] <= s or span[0] >= e) for s, e in seen_spans)

    for m in _PERCENT_RE.finditer(cleaned):
        val = float(m.group(1).replace(",", ""))
        found.append(Quantity("percent", val, f"{val:g}%", _is_negated(cleaned, m.start(), m.end())))
        seen_spans.append(m.span())

    for m in _AMOUNT_UNIT_RE.finditer(cleaned):
        if _overlaps(m.span()):
            continue
        num = float(m.group(1).replace(",", ""))
        unit = m.group(2).lower()
        val = num * _UNIT_MULT[unit]
        found.append(Quantity("amount", val, f"Rs. {val:,.0f}", _is_negated(cleaned, m.start(), m.end())))
        seen_spans.append(m.span())

    for m in _CURRENCY_RE.finditer(cleaned):
        if _overlaps(m.span()):
            continue
        val = float(m.group(1).replace(",", ""))
        found.append(Quantity("amount", val, f"Rs. {val:,.0f}", _is_negated(cleaned, m.start(), m.end())))
        seen_spans.append(m.span())

    for m in _DURATION_YEAR_RE.finditer(cleaned):
        if _overlaps(m.span()):
            continue
        val = float(m.group(1))
        found.append(Quantity("years", val, f"{val:g} years", _is_negated(cleaned, m.start())))
        seen_spans.append(m.span())

    for m in _DURATION_MONTH_RE.finditer(cleaned):
        if _overlaps(m.span()):
            continue
        months = float(m.group(1))
        years = round(months / 12.0, 4)
        found.append(Quantity("years", years, f"{months:g} months ({years:g} yrs)", _is_negated(cleaned, m.start())))
        seen_spans.append(m.span())

    for m in _DURATION_DAY_RE.finditer(cleaned):
        if _overlaps(m.span()):
            continue
        val = float(m.group(1))
        found.append(Quantity("days", val, f"{val:g} days", _is_negated(cleaned, m.start())))
        seen_spans.append(m.span())

    return found


def _close(kind: str, a: float, b: float) -> bool:
    if kind == "amount":
        return abs(a - b) <= 1.0
    return abs(a - b) <= 0.01


def _format_list(qs: list[Quantity]) -> list[str]:
    out: list[str] = []
    for q in qs:
        label = f"NOT {q.raw}" if q.negated else q.raw
        if label not in out:
            out.append(label)
    return out


def compare_claim_and_passage(
    claim_text: str,
    claim_numbers: list[str],
    passage_text: str,
) -> NumberCheckSummary:
    """Deterministically compare numeric quantities in a claim vs a passage."""
    claim_qs = extract_quantities(f"{claim_text} {' '.join(claim_numbers)}")
    passage_clean = _clean_text(passage_text)
    passage_qs = extract_quantities(passage_clean)

    # Check qualitative "zero charge / full money" claims against nonzero penalties.
    if _ZERO_CHARGE_CLAIM_RE.search(claim_text) and _NONZERO_CHARGE_PASSAGE_RE.search(passage_clean):
        nonzero_pcts = [q for q in passage_qs if q.kind == "percent" and q.value > 0]
        p_vals = _format_list(nonzero_pcts or passage_qs)[:4]
        return NumberCheckSummary(
            status="mismatch",
            claim_values=["0% / zero charge"],
            passage_values=p_vals or ["surrender/penalty charge mentioned"],
            note="Claim says zero charge, but the passage lists a charge, penalty, or forfeiture.",
        )

    if _FULL_MONEY_RE.search(claim_text) and _ZERO_PAYOUT_PASSAGE_RE.search(passage_clean):
        return NumberCheckSummary(
            status="mismatch",
            claim_values=["100% / full money"],
            passage_values=["0% payable / forfeited"],
            note="Claim says full money back, but the passage says 0% surrender value or forfeited.",
        )

    if not claim_qs:
        return NumberCheckSummary(
            status="not_applicable",
            claim_values=[],
            passage_values=_format_list(passage_qs)[:6],
            note="No numeric values to compare in this claim.",
        )

    matches: list[str] = []
    mismatches: list[str] = []
    compared_any = False

    for cq in claim_qs:
        same_kind = [pq for pq in passage_qs if pq.kind == cq.kind]
        if not same_kind:
            continue
        compared_any = True

        # Exact match with matching polarity (e.g. asserted 12% vs asserted 12%)
        pos_match = any(_close(cq.kind, cq.value, pq.value) and pq.negated == cq.negated for pq in same_kind)
        # Same number present in passage BUT negated! (e.g. "NO guaranteed 12% return")
        neg_conflict = any(_close(cq.kind, cq.value, pq.value) and pq.negated != cq.negated for pq in same_kind)

        if neg_conflict and not pos_match:
            mismatches.append(f"{cq.raw} vs negated {cq.raw} in document")
        elif pos_match:
            matches.append(cq.raw)
        else:
            p_repr = ", ".join(_format_list(same_kind)[:3])
            mismatches.append(f"{cq.raw} vs [{p_repr}]")

    if mismatches:
        return NumberCheckSummary(
            status="mismatch",
            claim_values=_format_list(claim_qs),
            passage_values=_format_list(passage_qs)[:6],
            note="Numeric mismatch found in Python: " + "; ".join(mismatches),
        )
    if compared_any and matches:
        return NumberCheckSummary(
            status="match",
            claim_values=_format_list(claim_qs),
            passage_values=_format_list(passage_qs)[:6],
            note="Python matched value(s): " + ", ".join(matches),
        )
    return NumberCheckSummary(
        status="inconclusive",
        claim_values=_format_list(claim_qs),
        passage_values=_format_list(passage_qs)[:6],
        note="Passage did not contain comparable values of the same unit.",
    )
