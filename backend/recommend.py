"""Find other exhibits a visitor may want to see."""

try:
    from .search import normalize
except ImportError:
    from search import normalize


_STOPWORDS = set("""
    avec apres avant aucun avait avons comme cette chose corps deux dans depuis dont elle elles
    encore entre etaient etait etre faire fait leurs leur meme nous notre parce part passe pendant
    personne place plus pour premier premiere puis quand quel quelle reste sans selon seule sous
    sont tout toute tres vers voir vous votre
""".split())


def _keywords(exhibit):
    text = " ".join(exhibit.get(key, "") for key in ("summary", "story"))
    return {word for word in normalize(text).split() if len(word) >= 4 and word not in _STOPWORDS}


def related(exhibit_id: str, exhibits, limit: int = 3) -> list:
    """Return IDs with a short French explanation in stable relevance order."""
    items = list(exhibits)
    original = next((item for item in items if item["id"] == exhibit_id), None)
    if original is None or limit <= 0:
        return []
    keywords = _keywords(original)
    ranked = []
    for candidate in items:
        if candidate["id"] == exhibit_id:
            continue
        same_room = candidate["room"] == original["room"]
        distance = abs(candidate["year"] - original["year"])
        same_inventor = bool(original.get("inventor")) and candidate.get("inventor") == original["inventor"]
        overlap = len(keywords & _keywords(candidate))
        score = 8 * same_room + max(0, 5 - distance) + 4 * same_inventor + min(overlap, 5)
        if same_room:
            reason = "même salle"
        elif distance == 0:
            reason = "la même année"
        elif same_inventor:
            reason = "même inventeur"
        elif overlap:
            reason = "un sujet proche"
        elif distance < 5:
            reason = "une date proche"
        else:
            continue
        ranked.append((-score, distance, candidate["id"], reason))
    return [{"exhibit_id": key, "reason": reason}
            for _, _, key, reason in sorted(ranked)[:limit]]
