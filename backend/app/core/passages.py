"""Split parsed Document AI pages into searchable passages with page numbers."""

import re

from app.models.schemas import ParsedDocument, Passage

_SENTENCE_SPLIT_RE = re.compile(r"(?<=[.!?])\s+")


def _split_long_text(text: str, max_chars: int = 650) -> list[str]:
    text = text.strip()
    if len(text) <= max_chars:
        return [text] if text else []

    chunks: list[str] = []
    current = ""
    for sentence in _SENTENCE_SPLIT_RE.split(text):
        candidate = f"{current} {sentence}".strip()
        if len(candidate) <= max_chars:
            current = candidate
        else:
            if current:
                chunks.append(current)
            # Handle rare single giant line without punctuation.
            while len(sentence) > max_chars:
                chunks.append(sentence[:max_chars].strip())
                sentence = sentence[max_chars:].strip()
            current = sentence
    if current:
        chunks.append(current)
    return chunks


def split_document_into_passages(doc: ParsedDocument, *, max_chars: int = 650) -> list[Passage]:
    """Turn each page's layout blocks into passages while preserving page_num."""
    passages: list[Passage] = []
    for page in doc.pages:
        idx = 0
        if page.blocks:
            for block in page.blocks:
                raw = block.text.strip()
                if not raw:
                    continue
                # Keep tables together when reasonably sized so rows stay intact.
                limit = max_chars * 2 if (block.layout_tag or "").lower() == "table" else max_chars
                for piece in _split_long_text(raw, max_chars=limit):
                    idx += 1
                    passages.append(
                        Passage(
                            id=f"p{page.page_num}-{idx}",
                            page_num=page.page_num,
                            text=piece,
                            layout_tag=block.layout_tag,
                        )
                    )
        elif page.full_text.strip():
            for piece in _split_long_text(page.full_text, max_chars=max_chars):
                idx += 1
                passages.append(
                    Passage(
                        id=f"p{page.page_num}-{idx}",
                        page_num=page.page_num,
                        text=piece,
                    )
                )
    return passages


def normalize_for_match(text: str) -> str:
    """Normalize whitespace, quotes, and HTML tags for literal quote checks."""
    no_tags = re.sub(r"<[^>]+>", " ", text)
    normalized = (
        no_tags.replace("\u201c", '"')
        .replace("\u201d", '"')
        .replace("\u2018", "'")
        .replace("\u2019", "'")
        .replace("\u00a0", " ")
        .replace("\u20b9", "rs.")
    )
    return re.sub(r"\s+", " ", normalized).strip().lower()


def quote_exists_in_page(quote: str, page_text: str) -> bool:
    """Verify an exact quote literally appears inside the parsed page text."""
    q_norm = normalize_for_match(quote)
    p_norm = normalize_for_match(page_text)
    if len(q_norm) < 6:
        return False
    return q_norm in p_norm
