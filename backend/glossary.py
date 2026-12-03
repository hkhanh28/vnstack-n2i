"""Mark the first mention of each glossary entry in a piece of text."""

import re

try:
    from .search import normalize
except ImportError:
    from search import normalize


_TOKEN = re.compile(r"(?:[^\W_][\u0300-\u036f]*)+", re.UNICODE)
_BETWEEN = re.compile(r"[\s'’\-–]+")


def annotate(text: str, glossary) -> list:
    terms = {}
    for entry in glossary:
        for field in ("term_fr", "term_en"):
            label = tuple(normalize(entry.get(field, "")).split())
            if label:
                terms.setdefault(label, entry["id"])
    max_length = max(map(len, terms), default=0)
    if not text or not max_length:
        return [{"text": text, "term": None}] if text else []

    tokens = list(_TOKEN.finditer(text))
    words = [normalize(match[0]) for match in tokens]
    segments, seen = [], set()
    cursor = position = 0
    while position < len(tokens):
        length = min(max_length, len(tokens) - position)
        for width in range(length, 0, -1):
            term = terms.get(tuple(words[position:position + width]))
            if term is None or term in seen:
                continue
            start = tokens[position].start()
            stop = tokens[position + width - 1].end()
            if any(not _BETWEEN.fullmatch(text[tokens[i].end():tokens[i + 1].start()])
                   for i in range(position, position + width - 1)):
                continue
            if start > cursor:
                segments.append({"text": text[cursor:start], "term": None})
            segments.append({"text": text[start:stop], "term": term})
            seen.add(term)
            cursor = stop
            position += width
            break
        else:
            position += 1
    if cursor < len(text):
        segments.append({"text": text[cursor:], "term": None})
    return segments
