"""Plain-text visitor map for the museum home page."""

from collections import defaultdict
from collections.abc import Iterable, Mapping
from textwrap import fill
from typing import Any


def is_curl_request(user_agent: str | None, accept: str | None) -> bool:
    """Select the text map for curl and clients that do not request HTML."""
    return "curl" in (user_agent or "").lower() or "text/html" not in (accept or "").lower()


def render_museum_text(
    rooms: Iterable[Mapping[str, Any]],
    exhibits: Iterable[Mapping[str, Any]],
    width: int = 80,
) -> str:
    """Render the catalogue in its given order with one section per room."""
    if width < 1:
        raise ValueError("width must be positive")
    width = min(width, 80)
    groups = defaultdict(list)
    for exhibit in exhibits:
        groups[exhibit["room"]].append(exhibit)

    lines = [
        "VNSTACK | MUSEUM OF THE FUTURE",
        "Bienvenue au Musée des réussites de l’humanité.",
        "Parcourez les salles pour découvrir les inventions de 2006 à 2046.",
    ]
    for room in rooms:
        lines.extend(["", room["name"], room["description"]])
        for item in groups[room["id"]]:
            lines.append(f"  {item['year']}  {item['name']}  ({item['id']})")

    lines.extend(["", "Explorer les salles : /rooms",
                  "Lire une fiche : /exhibits/{id} (remplacez {id} par son identifiant)."])
    return "\n".join(fill(line, width=width) for line in lines) + "\n"
