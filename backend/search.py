"""Rank catalogue matches without a search service."""

import re
import unicodedata


_WORDS = re.compile(r"[^\W_]+", re.UNICODE)
_YEARS = re.compile(r"([0-9]{4})(?:\s*[-–—]\s*([0-9]{4}))?")
_WEIGHTS = {"name": 24, "summary": 12, "story": 6, "impact": 6, "inventor": 3}


def normalize(text: str) -> str:
    folded = unicodedata.normalize("NFKD", text.casefold())
    return " ".join(_WORDS.findall("".join(c for c in folded if not unicodedata.combining(c))))


def _one_edit(a: str, b: str) -> bool:
    if min(len(a), len(b)) < 5 or abs(len(a) - len(b)) > 1:
        return False
    if len(a) == len(b):
        return sum(x != y for x, y in zip(a, b)) <= 1
    if len(a) > len(b):
        a, b = b, a
    for index, (left, right) in enumerate(zip(a, b)):
        if left != right:
            return a[index:] == b[index + 1:]
    return True


def search(query: str, exhibits, lang: str = "fr", room: str | None = None, limit: int = 20) -> list:
    """Return results sorted by relevance, year and ID."""
    query = query.strip()
    if not query or limit <= 0 or len(query) > 1024:
        return []
    year_match = _YEARS.fullmatch(query)
    if year_match:
        start = int(year_match[1])
        end = int(year_match[2] or year_match[1])
        return [
            {"exhibit": exhibit, "score": 1, "matched_fields": ["year"]}
            for exhibit in sorted(exhibits, key=lambda e: (e["year"], e["id"]))
            if start <= exhibit["year"] <= end and (room is None or exhibit["room"] == room)
        ][:limit]

    phrase = normalize(query)
    tokens = set(phrase.split())
    if not tokens:
        return []
    results = []
    for exhibit in exhibits:
        if room is not None and exhibit["room"] != room:
            continue
        fields = {}
        for field in _WEIGHTS:
            value = exhibit.get(f"{field}_en") if lang == "en" else None
            fields[field] = normalize(value or exhibit.get(field, ""))
        matched = set()
        score = 0
        name_prefix = fields["name"].startswith(phrase)
        for token in tokens:
            matches = []
            for field, value in fields.items():
                words = value.split()
                if token in words:
                    matches.append(_WEIGHTS[field])
                elif field == "name" and name_prefix and any(word.startswith(token) for word in words):
                    matches.append(_WEIGHTS[field] / 2)
                elif any(_one_edit(token, word) for word in words):
                    matches.append(_WEIGHTS[field] / 2)
                else:
                    continue
                matched.add(field)
            if not matches:
                break
            score += max(matches)
        else:
            if fields["name"] == phrase:
                score += 100 * len(tokens)
            elif name_prefix:
                matched.add("name")
                score += 50 * len(tokens)
            results.append({"exhibit": exhibit, "score": score,
                            "matched_fields": [field for field in _WEIGHTS if field in matched]})
    return sorted(results, key=lambda hit: (
        -hit["score"], hit["exhibit"]["year"], hit["exhibit"]["id"]
    ))[:limit]


def suggest(prefix: str, exhibits, limit: int = 8) -> list[str]:
    """Give de-duplicated catalogue values starting with the normalized prefix."""
    prefix = normalize(prefix)
    if not prefix or limit <= 0:
        return []
    options = {}
    for exhibit in exhibits:
        for value in (exhibit["name"], exhibit.get("name_en"), exhibit["room"],
                      exhibit.get("inventor"), str(exhibit["year"])):
            if value:
                key = normalize(value)
                if key.startswith(prefix):
                    options.setdefault(key, value)
    return [options[key] for key in sorted(options)[:limit]]
