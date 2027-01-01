"""Deterministic 5-point "Before You Sign" key-clause scanner.

Pure Python, zero extra API calls. Scans already-parsed Document AI pages for
the five policy areas buyers most commonly misunderstand and returns ONLY
verbatim sentences verified inside the source page text (or found=False).
"""

import re

from app.core.evidence import passage_to_clean_lines
from app.core.masking import mask_sensitive_text
from app.core.passages import quote_exists_in_page
from app.models.schemas import ParsedDocument, RedFlagItem

_TOPICS: list[tuple[str, str, str, list[re.Pattern[str]]]] = [
    (
        "lock_in",
        "Lock-in & withdrawal limits",
        "लॉक-इन और निकासी की शर्तें",
        [
            re.compile(r"\b(lock[\s-]?in|cannot withdraw|partial withdrawal|unrestricted withdrawal)\b", re.I),
            re.compile(r"\b(fifth policy anniversary|5 policy years|after year \d+|after \d+ years?)\b", re.I),
        ],
    ),
    (
        "charges",
        "Surrender, penalty & exit charges",
        "सरेंडर, पेनल्टी और कटौती",
        [
            re.compile(r"\b(surrender\s+(value|charge|request)|prepayment penalty|forfeit(?:ed)?|exit load)\b", re.I),
            re.compile(r"\b(applicable deductions?|less applicable charges|penalty-free|free of charges?)\b", re.I),
        ],
    ),
    (
        "returns",
        "Guaranteed vs. illustrative returns",
        "गारंटीड बनाम अनुमानित रिटर्न",
        [
            re.compile(r"\b(does not guarantee|not guaranteed|no annual return rate|not a promise)\b", re.I),
            re.compile(r"\b(illustrative|estimate based on assumptions|conditional and may differ)\b", re.I),
        ],
    ),
    (
        "waiting_exclusions",
        "Waiting period, exclusions & lapse",
        "वेटिंग पीरियड, अपवाद और लैप्स",
        [
            re.compile(r"\b(waiting period|exclusions?|non-disclosure|policy lapse|grace period|paid-up)\b", re.I),
            re.compile(r"\b(reduced,\s*delayed or declined|not automatically approved|reinstatement)\b", re.I),
        ],
    ),
    (
        "free_look",
        "Free-look / cooling-off deadline",
        "फ़्री-लुक रद्द करने की समयसीमा",
        [
            re.compile(r"\b(free[\s-]?look|cooling[\s-]?off)\b", re.I),
            re.compile(r"\b(30[\s-]*(calendar[\s-]*)?days?|15[\s-]*(calendar[\s-]*)?days?)\b", re.I),
        ],
    ),
]


def _score_line(line: str, patterns: list[re.Pattern[str]]) -> float:
    score = 0.0
    matched_any = False
    for idx, pat in enumerate(patterns):
        hits = len(pat.findall(line))
        if hits:
            matched_any = True
            score += (2.5 if idx == 0 else 1.5) + min(hits - 1, 2) * 0.5
    if not matched_any:
        return 0.0
    if re.search(r"\b(not|no|never|cannot|less|may be|subject to)\b", line, re.I):
        score += 0.4
    if re.search(r"\d+%|\d+\s*(days?|years?|months?)|INR|Rs\.?|₹", line, re.I):
        score += 0.35
    # Slight penalty for overly tiny headers or huge walls of text.
    if len(line) < 28:
        score -= 1.0
    elif len(line) > 320:
        score -= 0.4
    return score


def scan_policy_red_flags(doc: ParsedDocument) -> list[RedFlagItem]:
    """Return one best verbatim verified line per topic (or found=False)."""
    results: list[RedFlagItem] = []

    page_lines: list[tuple[int, str, list[str]]] = []
    for page in doc.pages:
        raw_source = "\n\n".join(b.text for b in page.blocks if b.text.strip()) if page.blocks else page.full_text
        if not raw_source.strip():
            continue
        lines = passage_to_clean_lines(raw_source)
        page_lines.append((page.page_num, page.full_text or raw_source, lines))

    for topic_id, title_en, title_hi, patterns in _TOPICS:
        best_score = 0.0
        best_page: int | None = None
        best_quote = ""

        for page_num, full_text, lines in page_lines:
            for line in lines:
                score = _score_line(line, patterns)
                if score <= 0 or score <= best_score:
                    continue
                if not quote_exists_in_page(line, full_text):
                    continue
                best_score = score
                best_page = page_num
                best_quote = line

        if best_page is not None and best_quote:
            trimmed = best_quote if len(best_quote) <= 280 else best_quote[:280].rsplit(" ", 1)[0] + "..."
            results.append(
                RedFlagItem(
                    id=topic_id,
                    title_en=title_en,
                    title_hi=title_hi,
                    found=True,
                    page_num=best_page,
                    quote=mask_sensitive_text(trimmed),
                )
            )
        else:
            results.append(
                RedFlagItem(
                    id=topic_id,
                    title_en=title_en,
                    title_hi=title_hi,
                    found=False,
                    page_num=None,
                    quote=None,
                )
            )

    return results
