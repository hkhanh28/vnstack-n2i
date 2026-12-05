"""Select a museum language and copy localized catalogue fields."""

import re
from copy import deepcopy


_LANGUAGES = {"fr", "en"}
_TRANSLATABLE = ("name", "description", "summary", "story", "impact", "fragment",
                 "audio", "kids", "description_longue")
_TAG = re.compile(r"[a-z]{2,8}(?:-[a-z0-9]{1,8})*", re.ASCII)
_QUALITY = re.compile(r"(?:0(?:\.[0-9]{0,3})?|1(?:\.0{0,3})?)", re.ASCII)


def pick_language(accept_language_header: str | None, explicit_lang: str | None = None) -> str:
    """Prefer a supported explicit language, or the best matching HTTP range."""
    explicit = (explicit_lang or "").strip().lower()
    if explicit in _LANGUAGES:
        return explicit

    preferences = {}
    wildcard = None
    for position, item in enumerate((accept_language_header or "").split(",")):
        tag, *parameters = (part.strip().lower() for part in item.split(";"))
        if tag != "*" and not _TAG.fullmatch(tag):
            continue
        quality = 1.0
        if parameters:
            if len(parameters) != 1:
                continue
            key, _, value = parameters[0].partition("=")
            if key.strip() != "q" or not _QUALITY.fullmatch(value.strip()):
                continue
            quality = float(value)
        preference = (quality, -position)
        lang = tag.split("-", 1)[0]
        if lang in _LANGUAGES:
            preferences[lang] = max(preferences.get(lang, preference), preference)
        elif tag == "*":
            wildcard = max(wildcard or preference, preference)

    if wildcard:
        for lang in ("fr", "en"):
            preferences.setdefault(lang, wildcard)
    if not preferences or max(preferences.values())[0] == 0:
        return "fr"
    return max(("fr", "en"), key=lambda lang: preferences.get(lang, (-1, 0)))


def localize(obj: dict, lang: str) -> dict:
    """Return a detached copy with available translations in the public fields."""
    result = deepcopy(obj)
    if lang == "en":
        for field in _TRANSLATABLE:
            translation = result.get(f"{field}_en")
            if isinstance(translation, str) and translation.strip():
                result[field] = translation
    return result
