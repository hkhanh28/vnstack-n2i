"""Serialize the museum catalogue for clients outside the site."""

import csv
import io
import json
from xml.etree import ElementTree as ET
from urllib.parse import quote


_CSV_FIELDS = ("id", "name", "year", "room", "summary", "inventor", "story", "impact", "fragment")
_MUSEUM = "Le Musée des Réussites de l’Humanité"


def _permalink(site_url, section, slug):
    return f"{site_url.rstrip('/')}/#/{section}/{quote(slug, safe='')}"


def to_csv(exhibits) -> str:
    output = io.StringIO(newline="")
    writer = csv.DictWriter(output, _CSV_FIELDS, extrasaction="ignore", dialect="excel")
    writer.writeheader()
    writer.writerows(exhibits)
    return output.getvalue()


def _markdown(text):
    special = set("\\`*_{}[]<>()#+-.!|")
    return "".join(f"\\{char}" if char in special else char for char in " ".join(text.split()))


def to_markdown(exhibits, rooms=()) -> str:
    names = {room["id"]: room["name"] for room in rooms}
    groups = {}
    for item in exhibits:
        groups.setdefault(item["room"], []).append(item)
    lines = [f"# {_MUSEUM}", ""]
    for room, entries in groups.items():
        lines.extend([f"## {_markdown(names.get(room, room.title()))}", ""])
        for item in entries:
            lines.extend([f"- **{_markdown(item['name'])}** ({item['year']}) — {_markdown(item.get('summary', ''))}"])
        lines.append("")
    return "\n".join(lines)


def _element(parent, tag, value):
    ET.SubElement(parent, tag).text = value


def _xml(root):
    return ET.tostring(root, encoding="utf-8", xml_declaration=True).decode("utf-8")


def to_rss(exhibits, site_url: str) -> str:
    root = ET.Element("rss", version="2.0")
    channel = ET.SubElement(root, "channel")
    _element(channel, "title", _MUSEUM)
    _element(channel, "link", site_url)
    _element(channel, "description", "Les pièces du catalogue du musée.")
    for exhibit in exhibits:
        item = ET.SubElement(channel, "item")
        url = _permalink(site_url, "exhibit", exhibit["id"])
        _element(item, "title", exhibit["name"])
        _element(item, "link", url)
        _element(item, "guid", url)
        _element(item, "description", exhibit.get("summary", ""))
    return _xml(root)


# The Sitemaps 0.9 protocol namespace — a constant identifier, not a request URL.
SITEMAP_NS = "http://www.sitemaps.org/schemas/sitemap/0.9"  # NOSONAR

def to_sitemap(exhibits, rooms, site_url: str) -> str:
    """List the crawlable entry URL of the HashRouter-based website."""
    root = ET.Element("urlset", xmlns=SITEMAP_NS)
    _element(ET.SubElement(root, "url"), "loc", site_url.split("#", 1)[0].rstrip("/") + "/")
    return _xml(root)


def to_json_ld(exhibit: dict, site_url: str) -> str:
    return json.dumps({
        "@context": "https://schema.org",
        "@type": "CreativeWork",
        "name": exhibit["name"],
        "url": _permalink(site_url, "exhibit", exhibit["id"]),
        "description": exhibit.get("summary", ""),
        "dateCreated": str(exhibit["year"]),
        "contentLocation": {"@type": "Museum", "name": _MUSEUM, "url": site_url},
    }, ensure_ascii=False).replace("<", "\\u003c")


def _ics_text(value):
    return (value.replace("\\", "\\\\").replace("\r\n", "\n").replace("\r", "\n")
            .replace("\n", "\\n").replace(";", "\\;").replace(",", "\\,"))


def _fold_ics(line):
    lines = []
    current = ""
    size = 0
    for char in line:
        width = len(char.encode("utf-8"))
        if size + width > 75:
            lines.append(current)
            current, size = " ", 1
        current += char
        size += width
    lines.append(current)
    return "\r\n".join(lines)


def to_ics(exhibits) -> str:
    lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//VNStack//Museum Catalogue//FR",
             "CALSCALE:GREGORIAN"]
    for exhibit in exhibits:
        lines.extend(["BEGIN:VEVENT", f"UID:{_ics_text(exhibit['id'])}@vnstack",
                      "DTSTAMP:20261203T000000Z",
                      f"DTSTART;VALUE=DATE:{exhibit['year']:04d}0101",
                      f"SUMMARY:{_ics_text(exhibit['name'])}",
                      f"DESCRIPTION:{_ics_text(exhibit.get('summary', ''))}", "END:VEVENT"])
    lines.append("END:VCALENDAR")
    return "\r\n".join(map(_fold_ics, lines)) + "\r\n"
