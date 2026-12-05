"""Plain-text visitor screens for the "curl-moi ça" challenge.

Every screen stays within `width` visible columns: ANSI escape sequences
count as zero width. Words are kept intact, even when a single word is
wider than the requested width. Colours are 24-bit ANSI and are
disabled when `color=False` (no TTY support or ?nocolor=1).
"""
from __future__ import annotations

import re
import textwrap
from collections import defaultdict
from collections.abc import Iterable, Mapping
from itertools import zip_longest
from typing import Any

# --------------------------------------------------------------------------- #
# ANSI helpers
# --------------------------------------------------------------------------- #

_ESC = "\x1b["
RESET = f"{_ESC}0m"
BOLD = f"{_ESC}1m"
DIM = f"{_ESC}2m"

# Web palette, one accent per room (ink #0E1116 / paper #F2EDE4 / dust #9A9387)
ROOM_COLORS: dict[str, tuple[int, int, int]] = {
    "energy": (200, 135, 47),    # #C8872F
    "health": (46, 125, 114),    # #2E7D72
    "space": (107, 91, 166),     # #6B5BA6
    "society": (192, 91, 77),    # #C05B4D
    "nature": (95, 122, 63),     # #5F7A3F
    "culture": (156, 91, 60),    # #9C5B3C
}
CHROME = (154, 147, 135)         # dust

_ANSI_RE = re.compile(r"\x1b\[[0-9;]*m")


def _rgb(r: int, g: int, b: int) -> str:
    return f"{_ESC}38;2;{r};{g};{b}m"


def _paint(text: str, code: str, color: bool) -> str:
    return f"{code}{text}{RESET}" if color else text


def strip_ansi(text: str) -> str:
    """Remove ANSI SGR sequences (used by tests to measure visible width)."""
    return _ANSI_RE.sub("", text)


def vlen(text: str) -> int:
    """Visible length: ANSI escapes count as zero width."""
    return len(strip_ansi(text))


def pad(text: str, width: int) -> str:
    """Right-pad to a *visible* width (ANSI-safe)."""
    return text + " " * max(0, width - vlen(text))


def wrap(text: str, width: int) -> list[str]:
    return textwrap.wrap(
        strip_ansi(text), width=width,
        break_long_words=False, break_on_hyphens=False,
    ) or [""]


def escape_terminal_text(text: str) -> str:
    """Make C0/C1 controls visible, so visitor input cannot drive a terminal."""
    return re.sub(r"[\x00-\x1f\x7f-\x9f]",
                  lambda match: f"\\x{ord(match[0]):02x}", text)


def _table_row(cells: list[str], widths: list[int], codes: list[str], color: bool) -> list[str]:
    """Wrap plain cells, then pad and colour each physical table row."""
    columns = [wrap(cell, width) for cell, width in zip(cells, widths)]
    return [
        "".join(_paint(pad(cell, width), code, color)
                for cell, width, code in zip(row, widths, codes)).rstrip()
        for row in zip_longest(*columns, fillvalue="")
    ]


# --------------------------------------------------------------------------- #
# Shared pieces
# --------------------------------------------------------------------------- #

COMMANDS: list[tuple[str, str]] = [
    ("/salles", "les six salles du musée"),
    ("/salle/{id}", "une salle et ses expositions"),
    ("/expo/{id}", "la fiche d'une exposition"),
    ("/souvenir", "laisser une note (POST, texte=bonjour)"),
    ("/memoire", "ce que les visiteurs ont ravivé"),
    ("/memory", "la mémoire collective en JSON"),
    ("/exhibits/{id}", "fiche JSON d'une exposition"),
    ("/rooms", "les salles en JSON"),
]


def _progress_bar(saved: int, total: int, bar_len: int) -> str:
    if total <= 0:
        return "░" * bar_len
    filled = round(bar_len * saved / total)
    return "█" * filled + "░" * (bar_len - filled)


def _header(width: int, color: bool) -> list[str]:
    """ASCII museum header: box-drawing frame, fog-like shading, bold title."""
    if width < 44:
        return (
            wrap("MUSEUM OF HUMAN ACHIEVEMENTS", width)
            + wrap("musée des réussites de l'humanité · 2006-2046", width)
        )
    inner = width - 2
    bar = "─" * inner
    fog = ("░▒▓█▓▒░" * ((inner // 7) + 1))[:inner]  # dissolving edges
    title = "MUSEUM OF HUMAN ACHIEVEMENTS"
    sub = "musée des réussites de l'humanité · 2006–2046"
    t_left = max(0, (inner - len(title)) // 2)
    s_left = max(0, (inner - len(sub)) // 2)
    chrome = _rgb(*CHROME)

    def frame(line: str) -> str:
        return _paint("│", chrome, color) + line + _paint("│", chrome, color)

    return [
        _paint("┌" + bar + "┐", chrome, color),
        frame(_paint(fog, chrome, color)),
        frame(" " * t_left + _paint(title, BOLD, color)
              + " " * max(0, inner - t_left - len(title))),
        frame(" " * s_left + _paint(sub, DIM, color)
              + " " * max(0, inner - s_left - len(sub))),
        frame(_paint(fog, chrome, color)),
        frame(" " * inner),
        _paint("└" + bar + "┘", chrome, color),
    ]


def _command_list(width: int, color: bool) -> list[str]:
    lines = [_paint("Commandes disponibles :", BOLD, color)]
    if width >= 44:
        for cmd, desc in COMMANDS:
            desc_lines = wrap(desc, width - 20)
            lines.append(pad(_paint(cmd, _rgb(*CHROME), color), 20) + desc_lines[0])
            lines.extend(" " * 20 + line for line in desc_lines[1:])
    else:
        for cmd, desc in COMMANDS:
            lines.extend(wrap(f"{cmd} — {desc}", width))
    return lines


def suivant(target: str, base_url: str, width: int) -> list[str]:
    url = f"{base_url}{target}" if base_url else target
    return wrap(f"Suivant : curl -s {url}", width)


def _souvenir_command(base_url: str, width: int) -> list[str]:
    url = f"{base_url or 'http://localhost:8000'}/souvenir"
    command = f'curl -s -X POST {url} -d "texte=bonjour"'
    if len(command) <= width:
        return [command]
    # A shell continuation keeps the displayed command safe to copy verbatim.
    return [f"curl -s -X POST {url} \\", '  -d "texte=bonjour"']


def room_accent_code(room_id: str) -> str:
    return _rgb(*ROOM_COLORS.get(room_id, CHROME))


# --------------------------------------------------------------------------- #
# Screens
# --------------------------------------------------------------------------- #

def _museum_map(rooms: list[Mapping[str, Any]], width: int, color: bool) -> list[str]:
    """Boxed ASCII floor plan of the six rooms (two columns, three rows).

    Each room is a mini-frame coloured with its room accent. Chrome (the
    outer frame) stays the shared dust tone. Skipped when the terminal is
    too narrow to lay out two cells side by side.
    """
    if len(rooms) != 6 or width < 40:
        return []
    inner_w = max(vlen(r["name"]) for r in rooms)   # widest accent/name
    cell_w = inner_w + 2                             # │name│
    gap = 3
    row_w = cell_w * 2 + gap
    pad_l = 2
    inner = row_w + pad_l * 2
    if inner + 2 > width:
        pad_l = max(0, (width - 2 - row_w) // 2)
        inner = row_w + pad_l * 2
        if inner + 2 > width:
            return []
    hbar = "─" * inner
    chrome = _rgb(*CHROME)
    blank = " " * inner

    def frame(line: str) -> str:
        return _paint("│", chrome, color) + line + _paint("│", chrome, color)

    def cell(name: str, accent: str) -> list[str]:
        return [
            "┌" + "─" * inner_w + "┐",
            "│" + _paint(pad(name, inner_w), BOLD + accent, color) + "│",
            "└" + "─" * inner_w + "┘",
        ]

    lines: list[str] = [_paint("┌" + hbar + "┐", chrome, color)]
    t_left = max(0, (inner - len("PLAN DU MUSÉE")) // 2)
    lines.append(frame(" " * t_left + _paint("PLAN DU MUSÉE", BOLD, color)
                       + " " * max(0, inner - t_left - len("PLAN DU MUSÉE"))))
    frames = []
    for i in range(0, len(rooms), 2):
        pair = rooms[i:i + 2]
        c0 = cell(pair[0]["name"], room_accent_code(pair[0]["id"]))
        c1 = cell(pair[1]["name"], room_accent_code(pair[1]["id"])) if len(pair) == 2 else [blank, blank, blank]
        for row0, row1 in zip(c0, c1):
            row = " " * pad_l + row0 + " " * gap + row1
            frames.append(row)
        if i + 2 < len(rooms):
            frames.append(" " * pad_l + " " * row_w)
    for row in frames:
        lines.append(frame(row))
    lines.append(_paint("└" + hbar + "┘", chrome, color))
    return lines


def _room_exhibit_table(
    rows: list[Mapping[str, Any]], room_id: str, width: int, color: bool,
) -> list[str]:
    """Aligned ANNÉE | NOM | ID table; ids keep their parens for grep."""
    if not rows:
        return []
    year_w = 7
    id_w = min(max(12, max(len(e["id"]) for e in rows) + 4), 30)
    name_w = max(8, width - year_w - id_w - 2)
    head = pad("ANNÉE", year_w) + pad("NOM", name_w) + pad("ID", id_w)
    accent = room_accent_code(room_id)
    lines = [_paint(head, DIM, color)]
    for e in rows:
        lines += _table_row(
            [str(e["year"]).rjust(year_w - 1), e["name"], f"({e['id']})"],
            [year_w, name_w, id_w], ["", BOLD, accent], color,
        )
    return lines


def render_museum_text(
    rooms: Iterable[Mapping[str, Any]],
    exhibits: Iterable[Mapping[str, Any]],
    width: int = 80,
    color: bool = False,
    memory_saved: int = 0,
    memory_total: int = 36,
    base_url: str = "",
) -> str:
    """Root screen: name, three lines of purpose, memory bar, commands."""
    if width < 1:
        raise ValueError("width must be positive")
    rooms = list(rooms)
    groups: dict[str, list[Mapping[str, Any]]] = defaultdict(list)
    for exhibit in exhibits:
        groups[exhibit["room"]].append(exhibit)

    lines: list[str] = _header(width, color)
    lines.append(_paint("Tout semble s'effacer.", BOLD, color))
    lines += wrap(
        "Ce musée garde les inventions et les découvertes de 2006 à 2046.", width)
    lines += wrap(
        "Sa mémoire s'efface : la visite retient, le souvenir ravive.", width)
    lines.append("")

    # the museum's remaining memory (collective, revived by visitors)
    if width >= 40:
        bar_len = max(2, width - 34)
        bar = _progress_bar(memory_saved, memory_total, bar_len)
        lines.append(_paint("Mémoire du musée : ", DIM, color)
                     + bar + _paint(f"  {memory_saved}/{memory_total}", BOLD, color))
    elif width >= 30:
        lines.append(f"Mémoire du musée : {memory_saved}/{memory_total}")
    else:
        lines.append(f"Mémoire : {memory_saved}/{memory_total}")

    lines.append("")
    lines += _museum_map(rooms, width, color)

    for room in rooms:
        accent = room_accent_code(room["id"])
        lines.append("")
        lines.append(_paint(room["name"], BOLD + accent, color))
        lines += wrap(room["description"], width)
        lines += _room_exhibit_table(groups[room["id"]], room["id"], width, color)

    lines.append("")
    lines += _command_list(width, color)
    lines += wrap("Laisser un souvenir :", width)
    lines += _souvenir_command(base_url, width)
    lines += suivant("/salles", base_url, width)
    return "\n".join(lines) + "\n"


def render_salles(
    rooms: Iterable[Mapping[str, Any]],
    width: int = 80,
    color: bool = False,
    base_url: str = "",
) -> str:
    """/salles: the six rooms as an aligned table (name, count, one-liner)."""
    if width < 1:
        raise ValueError("width must be positive")
    rooms = list(rooms)
    lines: list[str] = _header(width, color) + [""]
    lines.append(_paint("SALLES DU MUSÉE", BOLD, color))
    lines.append("")

    name_w = min(max(12, max((vlen(r["name"]) for r in rooms), default=7) + 2), 22)
    count_w = 4
    desc_col = name_w + count_w + 1
    desc_w = max(1, width - desc_col)
    head = pad("SALLE", name_w) + pad("EXPO", count_w) + " " + "DESCRIPTION"
    lines.append(_paint(head, DIM, color))
    for room in rooms:
        accent = room_accent_code(room["id"])
        name = _paint(room["name"].upper(), BOLD + accent, color)
        desc_lines = wrap(room["description"], desc_w)
        indent = " " * desc_col
        lines.append(pad(name, name_w) + pad(str(room["exhibit_count"]).rjust(count_w), count_w)
                     + " " + desc_lines[0])
        for extra in desc_lines[1:]:
            lines.append(indent + extra)

    first = rooms[0]["id"] if rooms else ""
    lines += suivant(f"/salle/{first}", base_url, width)
    return "\n".join(lines) + "\n"


def render_salle(
    room: Mapping[str, Any],
    exhibits: Iterable[Mapping[str, Any]],
    width: int = 80,
    color: bool = False,
    base_url: str = "",
) -> str:
    """/salle/{id}: one room, its exhibits as an aligned year|name|id table."""
    if width < 1:
        raise ValueError("width must be positive")
    exhibits = list(exhibits)
    accent = room_accent_code(room["id"])
    lines: list[str] = _header(width, color) + [""]
    lines.append(_paint(f"SALLE {room['name'].upper()}", BOLD, color))
    lines += wrap(room["description"], width)
    lines.append("")

    year_w = 7
    id_w = min(max(10, max((len(e["id"]) for e in exhibits), default=10) + 2), 26)
    name_w = max(8, width - year_w - id_w - 2)
    head = pad("ANNÉE", year_w) + pad("NOM", name_w) + pad("ID", id_w)
    lines.append(_paint(head, DIM, color))
    for ex in exhibits:
        lines += _table_row(
            [str(ex["year"]).rjust(year_w - 1), ex["name"], ex["id"]],
            [year_w, name_w, id_w], ["", BOLD, accent], color,
        )

    first = exhibits[0]["id"] if exhibits else ""
    lines += suivant(f"/expo/{first}" if first else "/salles", base_url, width)
    return "\n".join(lines) + "\n"


def render_expo(
    exhibit: Mapping[str, Any],
    room: Mapping[str, Any],
    width: int = 80,
    color: bool = False,
    base_url: str = "",
    next_id: str = "",
) -> str:
    """/expo/{id}: metadata, fragment line, wrapped story and impact."""
    if width < 1:
        raise ValueError("width must be positive")
    accent = room_accent_code(room["id"])
    lines: list[str] = _header(width, color) + [""]
    lines.append(_paint(exhibit["name"], BOLD, color))
    lines.append(f"Année : {exhibit['year']}")
    lines.append(f"Salle : {room['name']}")
    lines += wrap(f"Inventeur : {exhibit['inventor']}", width)
    lines.append("")

    fragment = f"Presque oublié : « {exhibit.get('fragment') or exhibit.get('summary', '')} »"
    lines += [_paint(line, accent, color) for line in wrap(fragment, width)]
    lines.append("")

    lines.append(_paint("HISTOIRE", BOLD + accent, color))
    lines += wrap(exhibit["story"], width)
    lines.append("")
    lines.append(_paint("IMPACT", BOLD + accent, color))
    lines += wrap(exhibit["impact"], width)

    lines += suivant(f"/expo/{next_id}" if next_id else "/salles", base_url, width)
    return "\n".join(lines) + "\n"


def render_memoire(
    revived: set[str],
    counts: dict[str, int],
    total: int,
    exhibit_total: int,
    width: int = 80,
    color: bool = False,
    base_url: str = "",
    notes: Iterable[str] = (),
) -> str:
    """/memoire: which exhibits were revived, and by how many visitors."""
    if width < 1:
        raise ValueError("width must be positive")
    lines: list[str] = _header(width, color) + [""]
    lines.append(_paint("MÉMOIRE DU MUSÉE", BOLD, color))
    lines.append(_paint("Ce que les visiteurs ravivent ne s'efface pas.", DIM, color))
    lines.append("")
    if width >= 40:
        bar_len = max(2, width - 34)
        bar = _progress_bar(total, exhibit_total, bar_len)
        lines.append(_paint("Mémoire du musée : ", DIM, color)
                     + bar + _paint(f"  {total}/{exhibit_total}", BOLD, color))
    elif width >= 30:
        lines.append(f"Mémoire du musée : {total}/{exhibit_total}")
    else:
        lines.append(f"Mémoire : {total}/{exhibit_total}")
    lines.append("")

    if not revived:
        lines.append("Personne n'a encore ravivé d'exposition.")
        lines += wrap("POST /souvenir avec expo={id} pour graver un objet dans la mémoire.", width)
    else:
        for exhibit_id in sorted(revived):
            accent = room_accent_code(store_room_of(exhibit_id))
            count = counts.get(exhibit_id, 0)
            once = "1 fois" if count == 1 else f"{count} fois"
            lines.append(pad(_paint(exhibit_id, accent, color), 28) + f"— ravivé {once}")

    notes = list(notes)
    lines.append("")
    lines += wrap(f"Souvenirs partagés : {len(notes)}", width)
    for note in notes[-10:]:  # the ten most recent
        lines += wrap(escape_terminal_text(note), width)
    lines += _souvenir_command(base_url, width)
    lines += suivant("/salles", base_url, width)
    return "\n".join(lines) + "\n"


def store_room_of(exhibit_id: str) -> str:
    """Room id of an exhibit, for colouring /memoire rows (lazy import)."""
    from store import get_exhibit  # local import: avoids a circular import at load
    ex = get_exhibit(exhibit_id)
    return ex["room"] if ex else ""


# --------------------------------------------------------------------------- #
# Curl detection (shared with the root route)
# --------------------------------------------------------------------------- #

_UA_RE = re.compile(r"(curl|wget|httpie)", re.IGNORECASE)


def is_terminal_agent(user_agent: str | None) -> bool:
    """True only for terminal clients (curl, wget, httpie), whatever they accept."""
    return bool(_UA_RE.search(user_agent or ""))


def is_curl_request(user_agent: str | None, accept: str | None) -> bool:
    """True for curl/wget/httpie clients, or anything that does not want HTML."""
    return bool(_UA_RE.search(user_agent or "")) or "text/html" not in (accept or "").lower()
