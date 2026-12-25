"""Keyword + financial synonym retrieval (top 3 passages per claim).

Deliberately plain Python — no embeddings or vector database needed for <=10 pages,
and every ranking signal is transparent and easy to inspect.
"""

import re

from app.models.schemas import Claim, Passage

STOPWORDS = {
    "a", "an", "and", "are", "as", "at", "be", "by", "can", "for", "from", "get",
    "hai", "in", "is", "it", "ka", "ke", "ki", "ko", "may", "me", "mein", "of",
    "on", "or", "par", "per", "se", "sir", "that", "the", "this", "to", "will",
    "with", "you", "your", "aap", "aapko", "yeh", "ye", "bhi", "hi", "sirf",
    "milega", "milta", "milegi", "hota", "hoti", "sakte", "hain", "tha", "thi",
    "is", "was", "were", "no", "not", "all", "any", "only", "after", "baad",
}

# Each group lets spoken Hinglish/everyday words match formal policy wording.
SYNONYM_GROUPS: list[set[str]] = [
    {"fd", "fixed deposit", "bank deposit", "savings", "safe", "deposit"},
    {"return", "returns", "guaranteed", "guarantee", "interest", "yield", "bonus", "irr", "non-guaranteed", "illustrated", "assured", "benefit"},
    {"lock-in", "lockin", "lock in", "lock", "tenure", "maturity", "term", "policy term", "completed", "years", "year", "saal"},
    {"premium", "ppt", "premium paying term", "pay", "payment", "annual", "yearly", "bharna", "har saal", "installment"},
    {"withdraw", "withdrawal", "partial withdrawal", "surrender", "exit", "cancel", "cash out", "nikaal", "nikal", "refund", "poora paisa", "full money", "forfeited", "gsv", "lapse"},
    {"charge", "charges", "fee", "fees", "penalty", "deduct", "deduction", "loss", "gst", "admin", "administration", "zero charge", "no charge", "free"},
    {"compulsory", "mandatory", "voluntary", "required", "forced", "tie-in", "bundle", "loan", "zaroori", "compulsion"},
    {"free-look", "freelook", "free look", "30 days", "return policy", "cancellation"},
    {"hospital", "accidental", "accident", "rider", "health", "cash", "medical", "cover", "benefit"},
]

CLAIM_TYPE_BOOST_TERMS: dict[str, set[str]] = {
    "returns": {"guaranteed", "non-guaranteed", "return", "returns", "bonus", "interest", "illustrated"},
    "lock_in": {"lock-in", "lock", "policy term", "maturity", "completed", "years"},
    "premium_term": {"premium", "paying", "term", "annual", "yearly"},
    "withdrawal": {"withdrawal", "withdraw", "surrender", "exit", "forfeited", "gsv"},
    "charges": {"charge", "charges", "surrender", "penalty", "fee", "deduct", "loss"},
    "compulsory": {"voluntary", "compulsory", "mandatory", "loan", "fixed deposit"},
    "other": set(),
}

_TOKEN_RE = re.compile(r"[a-z0-9%]+")
_NUMBER_RE = re.compile(r"\d+(?:\.\d+)?%?")


def _tokenize(text: str) -> set[str]:
    lower = text.lower().replace("\u20b9", "rs ")
    tokens = {t for t in _TOKEN_RE.findall(lower) if t not in STOPWORDS and len(t) > 1 or t.isdigit()}
    return tokens


def _expand_terms(claim_text: str, claim_type: str) -> set[str]:
    lower = claim_text.lower()
    expanded = _tokenize(claim_text)
    for group in SYNONYM_GROUPS:
        if any(phrase in lower for phrase in group):
            expanded.update(group)
    expanded.update(CLAIM_TYPE_BOOST_TERMS.get(claim_type, set()))
    return expanded


def _score_passage(claim: Claim, passage: Passage, expanded_terms: set[str], raw_tokens: set[str]) -> float:
    p_lower = passage.text.lower()
    p_tokens = _tokenize(passage.text)
    score = 0.0

    # Exact token overlap counts strongest.
    score += 2.0 * len(raw_tokens & p_tokens)

    # Synonym phrase/word matches bridge Hinglish <-> formal English policy text.
    for term in expanded_terms:
        if term in raw_tokens:
            continue
        if " " in term or "-" in term:
            if term in p_lower:
                score += 1.6
        elif term in p_tokens:
            score += 1.0

    # Matching numeric values (e.g., 12%, 5, 50000) strongly signals relevance.
    claim_nums = set(_NUMBER_RE.findall(f"{claim.text_english} {' '.join(claim.numbers)}".replace(",", "")))
    passage_nums = set(_NUMBER_RE.findall(p_lower.replace(",", "")))
    score += 1.2 * len(claim_nums & passage_nums)

    # Slight preference for non-tiny, substantive clauses over headers alone.
    if len(passage.text) < 40:
        score *= 0.7

    return round(score, 3)


def retrieve_top_passages(
    claim: Claim,
    passages: list[Passage],
    *,
    top_k: int = 3,
    min_score: float = 1.0,
) -> list[Passage]:
    """Return up to top_k passages ranked by keyword + synonym relevance."""
    query_text = f"{claim.text_original} {claim.text_english} {' '.join(claim.numbers)}"
    raw_tokens = _tokenize(query_text)
    expanded_terms = _expand_terms(query_text, claim.type)

    scored: list[Passage] = []
    for p in passages:
        score = _score_passage(claim, p, expanded_terms, raw_tokens)
        if score >= min_score:
            scored.append(p.model_copy(update={"score": score}))

    scored.sort(key=lambda item: item.score, reverse=True)
    return scored[:top_k]
