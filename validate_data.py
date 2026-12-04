"""Validate the autonomous museum resources, using only Python's standard library.

Run python validate_data.py for release checks. During authoring, --partial permits
unfinished packages. --check-links performs a separate, optional network audit.
It does not certify the truth of a claim or confer image reuse rights.
"""

import argparse
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
import json
from pathlib import Path
import re
import sys
from urllib.error import HTTPError, URLError
from urllib.parse import urlparse
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parent
DATA = ROOT / "frontend/public/data"
BANNED = re.compile(
    r"\b(?:révolutionnaire\w*|innovant\w*|incontournable\w*|emblématique\w*|"
    r"mythique\w*|iconique\w*|véritable\w*)\b|plongez au cœur de|"
    r"à l[’']aube de|il ne fait aucun doute que|laissez-vous transporter", re.I
)
WORDS = re.compile(r"[^\W_]+(?:[’'\-][^\W_]+)*", re.UNICODE)
ID = re.compile(r"[a-z0-9]+(?:-[a-z0-9]+)*\Z")
PROSE = {"title", "title_en", "summary", "summary_en", "story", "story_en",
         "kids", "kids_en", "falc", "audio", "audio_en", "description_longue",
         "description_longue_en", "text", "text_en", "pull_quote", "source_line",
         "term", "definition", "reason", "question", "explanation", "label",
         "image_caption", "introduction", "ordering_reason", "editorial_note"}
EXHIBIT_FIELDS = ("id", "title", "title_en", "summary", "summary_en", "story",
                  "story_en", "kids", "kids_en", "falc", "audio", "audio_en",
                  "description_longue")
COUNTS = {"milestones.json": 60, "future.json": 25, "glossaire.json": 40,
          "temoignages.json": 12, "parcours.json": 3, "quiz.json": 20,
          "chapters.json": 5}
ALLOWED_IMAGE_HOSTS = {"commons.wikimedia.org", "upload.wikimedia.org", "thumb.wikimedia.org", "images.nasa.gov",
                       "www.nasa.gov", "science.nasa.gov", "www.esa.int", "cdn.esawebb.org",
                       "home.cern", "cds.cern.ch", "www.europeana.eu", "gallica.bnf.fr",
                       "www.si.edu", "ids.si.edu", "www.rijksmuseum.nl", "www.metmuseum.org",
                       "images.metmuseum.org", "unsplash.com", "images.unsplash.com",
                       "www.pexels.com", "images.pexels.com"}


def words(text):
    return WORDS.findall(text) if isinstance(text, str) else []


def sentences(text):
    return [s.strip() for s in re.split(r"[.!?…]+(?:\s|$)", text) if s.strip()] if isinstance(text, str) else []


def validate(data_dir=DATA, partial=False):
    errors, warnings, documents = [], [], {}

    def fail(path, message):
        errors.append(f"{path}: {message}")

    def strings(obj, fields, path):
        for field in fields:
            if not isinstance(obj.get(field), str) or not obj[field].strip():
                fail(f"{path}.{field}", "expected a nonempty string")

    def url(value, path, image=False):
        if not isinstance(value, str):
            fail(path, "expected an HTTPS URL")
            return
        parsed = urlparse(value)
        if parsed.scheme != "https" or not parsed.hostname or parsed.username or parsed.password:
            fail(path, "expected a public HTTPS URL without credentials")
        if image and parsed.hostname not in ALLOWED_IMAGE_HOSTS:
            fail(path, "image host is outside the approved institutions")

    def source_list(obj, path):
        refs = obj.get("sources")
        if not isinstance(refs, list) or not refs:
            fail(path, "expected at least one source")
        else:
            for i, ref in enumerate(refs):
                url(ref, f"{path}.sources[{i}]")

    def image(obj, path):
        if not isinstance(obj, dict):
            fail(path, "expected an image object")
            return
        strings(obj, ("url", "credit", "licence", "source_page", "licence_url", "alt", "changes"), path)
        for key in ("url", "source_page"):
            url(obj.get(key), f"{path}.{key}", image=True)
        url(obj.get("licence_url"), f"{path}.licence_url")
        if obj.get("rights_verified") is not True:
            fail(path, "image rights must be explicitly verified")
        if not isinstance(obj.get("licence"), str) or not re.fullmatch(r"(?:CC BY(?:-SA)? [1-4]\.0(?: IGO)?|CC0 1\.0|Public domain \(NASA\)|Public domain \(US government\)|Public domain \(author dedication\))", obj.get("licence", "")):
            fail(path, "unsupported or unnamed image licence")

    def editorial(value, path, field=""):
        if isinstance(value, dict):
            for key, child in value.items():
                editorial(child, f"{path}.{key}", key)
        elif isinstance(value, list):
            for i, child in enumerate(value):
                editorial(child, f"{path}[{i}]", field)
        elif isinstance(value, str) and field in PROSE:
            if BANNED.search(value):
                fail(path, "banned word or construction")
            if "!" in value:
                fail(path, "exclamation mark")
            if re.search(r"(?:^|\n\s*\n)[^.!?\n]*\?", value):
                fail(path, "paragraph opens with a question")
            for sentence in sentences(value):
                limit = 15 if field == "falc" else 25
                if len(words(sentence)) > limit:
                    fail(path, f"sentence exceeds {limit} words ({len(words(sentence))})")
            if field in {"audio", "audio_en"}:
                if re.search(r"[()\d]", value):
                    fail(path, "audio contains parentheses or digits")
                rate = 120 if field == "audio" else 135
                duration = len(words(value)) * 60 / rate
                if not 35 <= duration <= 45:
                    fail(path, f"audio estimate {duration:.1f}s falls outside 35–45s")
                if not ("Regardez " in value if field == "audio" else "Look at " in value):
                    fail(path, "audio needs a precise visual invitation")
            if field == "description_longue" and not 2 <= len(sentences(value)) <= 4:
                fail(path, "long image description must contain 2–4 sentences")

    def rows(name):
        value = documents.get(name, [])
        if not isinstance(value, list):
            fail(name, "expected a list")
            return []
        if name in COUNTS and not partial and len(value) != COUNTS[name]:
            fail(name, f"expected {COUNTS[name]} records, got {len(value)}")
        seen, result = set(), []
        for i, obj in enumerate(value):
            path = f"{name}[{i}]"
            if not isinstance(obj, dict):
                fail(path, "expected an object")
                continue
            identifier = obj.get("id")
            if not isinstance(identifier, str) or not ID.fullmatch(identifier):
                fail(path, "invalid id")
            elif identifier in seen:
                fail(path, f"duplicate id {identifier}")
            else:
                seen.add(identifier)
            result.append(obj)
        return result

    if not data_dir.is_dir():
        fail(str(data_dir), "data directory missing")
    for path in sorted(data_dir.rglob("*.json")):
        try:
            if path.name in documents:
                fail(path.name, "duplicate filename in data directory tree")
            documents[path.name] = json.loads(path.read_text(encoding="utf-8"), object_pairs_hook=no_duplicate_keys)
        except (ValueError, OSError) as exc:
            fail(path.name, str(exc))
    if not partial:
        for name in (*COUNTS, "images.json", "manifest.json"):
            if name not in documents:
                fail(name, "required file missing")
    for name, value in documents.items():
        editorial(value, name)

    historical, future = rows("milestones.json"), rows("future.json")
    all_objects = historical + future
    all_ids = [obj.get("id") for obj in all_objects]
    if len(all_ids) != len(set(all_ids)):
        fail("catalogue", "ids must also be unique across history and projections")
    for name, entries, speculative in (("milestones.json", historical, False), ("future.json", future, True)):
        for obj in entries:
            path = f"{name}:{obj.get('id')}"
            strings(obj, EXHIBIT_FIELDS, path)
            year = obj.get("year")
            bounds = (2027, 2046) if speculative else (2006, 2026)
            if type(year) is not int or not bounds[0] <= year <= bounds[1]:
                fail(path, f"year must be within {bounds}")
            if type(obj.get("verified")) is not bool:
                fail(path, "verified must be a boolean")
            if obj.get("kind") != ("projection" if speculative else "history"):
                fail(path, "missing explicit truth/fiction classification")
            if speculative:
                if obj.get("label") != "Projection — ce musée imagine" or obj.get("image_lost") is not True:
                    fail(path, "projection label or image_lost missing")
                if obj.get("verified") is not False or obj.get("image") is not None:
                    fail(path, "fiction must not claim verification or show a documentary photograph")
                for key in ("summary", "story", "kids", "falc", "audio"):
                    value = obj.get(key)
                    if not isinstance(value, str) or not re.search(r"\b\w+(?:rait|raient|rions|riez)\b", value):
                        fail(f"{path}.{key}", "projection needs a conditional verb")
                for key in ("summary_en", "story_en", "kids_en", "audio_en"):
                    value = obj.get(key)
                    if not isinstance(value, str) or not re.search(r"\b(?:would|could|might)\b", value):
                        fail(f"{path}.{key}", "English projection needs a conditional construction")
            else:
                source_list(obj, path)
                image(obj.get("image"), f"{path}.image")
                if obj.get("verified") is False:
                    warnings.append(f"{path}: historical verification is incomplete")
    if historical and not partial:
        years = Counter(obj.get("year") for obj in historical)
        for year in range(2006, 2027):
            if not years[year]:
                fail("milestones.json", f"no record for {year}")
    known = set(all_ids)
    for chapter in rows("chapters.json"):
        path = f"chapter:{chapter.get('id')}"
        strings(chapter, ("title", "introduction", "pull_quote", "quote_type", "source_line"), path)
        if chapter.get("quote_type") != "museum_editorial":
            fail(path, "pull quote must be explicitly editorial, never a fabricated quotation")
        steps = chapter.get("steps")
        if not isinstance(steps, list) or not 8 <= len(steps) <= 12:
            fail(path, "expected 8–12 steps")
            continue
        length = len(words(chapter.get("introduction", "")))
        step_ids = set()
        for i, step in enumerate(steps):
            sub = f"{path}.steps[{i}]"
            if not isinstance(step, dict):
                fail(sub, "expected an object")
                continue
            strings(step, ("title", "text", "source_line"), sub)
            identifier = step.get("id")
            if not isinstance(identifier, str) or identifier in step_ids:
                fail(sub, "step id missing or duplicated")
            else:
                step_ids.add(identifier)
            if type(step.get("order")) is not int or step["order"] != i + 1:
                fail(sub, "step order must match its position")
            length += len(words(step.get("text", "")))
            source_list(step, sub)
            image(step.get("image"), f"{sub}.image")
            links = step.get("exhibit_ids", [])
            if not isinstance(links, list):
                fail(sub, "exhibit_ids must be a list")
                links = []
            for identifier in links:
                if identifier not in known:
                    fail(sub, f"unknown exhibit {identifier}")
        if not 800 <= length <= 1200:
            fail(path, f"expected 800–1200 narrative words, got {length}")
    for entry in rows("glossaire.json"):
        strings(entry, ("term", "definition"), f"glossary:{entry.get('id')}")
        if len(sentences(entry.get("definition", ""))) != 1:
            fail(str(entry.get("id")), "glossary definition must be one sentence")
    for entry in rows("temoignages.json"):
        path = f"testimony:{entry.get('id')}"
        strings(entry, ("label", "text", "persona"), path)
        if entry.get("fictional") is not True or entry.get("label") != "Texte de fiction écrit pour le musée":
            fail(path, "fictional testimony label missing")
    for entry in rows("parcours.json"):
        path = f"tour:{entry.get('id')}"
        strings(entry, ("title", "introduction", "ordering_reason"), path)
        stops = entry.get("stops", [])
        if not isinstance(stops, list) or len(stops) != 8:
            fail(path, "expected eight stops")
            continue
        ids = []
        for position, stop in enumerate(stops, 1):
            if not isinstance(stop, dict):
                fail(path, "expected a stop object")
                continue
            strings(stop, ("exhibit_id", "reason"), path)
            if stop.get("order") != position:
                fail(path, "stop order must match its position")
            ids.append(stop.get("exhibit_id"))
            if stop.get("exhibit_id") not in known:
                fail(path, "tour references an unknown exhibit")
        if len(set(ids)) != 8:
            fail(path, "tour must have eight distinct stops")
    for entry in rows("quiz.json"):
        path = f"quiz:{entry.get('id')}"
        strings(entry, ("question", "explanation", "exhibit_id"), path)
        if type(entry.get("answer")) is not bool:
            fail(path, "answer must be boolean")
        if entry.get("exhibit_id") not in known:
            fail(path, "unknown exhibit")
        source_list(entry, path)
    if "images.json" in documents:
        for entry in rows("images.json"):
            image(entry, f"image:{entry.get('id')}")
    manifest = documents.get("manifest.json")
    if isinstance(manifest, dict):
        for key in ("history", "projections", "chapters", "glossary", "testimonies", "tours", "quiz", "images"):
            if manifest.get(key) not in documents and not partial:
                fail("manifest.json", f"{key} does not name an available file")
        if manifest.get("integration_status") != "static-resources-only":
            fail("manifest.json", "integration status must match the delivered static resources")
        for name, count in manifest.get("counts", {}).items():
            if not isinstance(documents.get(name), list) or len(documents[name]) != count:
                fail("manifest.json", f"wrong count for {name}")
    elif manifest is not None:
        fail("manifest.json", "expected an object")
    return errors, warnings, documents


def no_duplicate_keys(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError(f"duplicate JSON key {key!r}")
        result[key] = value
    return result


def check_links(documents):
    urls = set()

    def visit(value):
        if isinstance(value, dict):
            for key, child in value.items():
                if key in {"url", "source_page", "licence_url"} and isinstance(child, str):
                    urls.add(child)
                elif key == "sources" and isinstance(child, list):
                    urls.update(item for item in child if isinstance(item, str))
                else:
                    visit(child)
        elif isinstance(value, list):
            for child in value:
                visit(child)

    def check(url):
        request = Request(url, headers={"User-Agent": "VNStack-content-audit/1.0"}, method="GET")
        try:
            with urlopen(request, timeout=15) as response:
                return url, response.status, None
        except HTTPError as exc:
            return url, exc.code, str(exc.reason)
        except (URLError, TimeoutError, OSError) as exc:
            return url, None, str(exc)

    visit(documents)
    with ThreadPoolExecutor(max_workers=4) as executor:
        return sorted(executor.map(check, urls))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--partial", action="store_true", help="authoring only: skip package totals")
    parser.add_argument("--check-links", action="store_true", help="perform a separate network audit")
    args = parser.parse_args()
    failures, notices, content = validate(partial=args.partial)
    for notice in notices:
        print(f"WARNING {notice}")
    for failure in failures:
        print(f"ERROR {failure}")
    link_failures = 0
    if args.check_links:
        for address, status, error in check_links(content):
            if error:
                link_failures += 1
                print(f"LINK UNRESOLVED {status or 'network'} {address}: {error}")
        print(f"Network audit: {link_failures} unresolved links; server blocking is not proof of a broken URL.")
    counts = ", ".join(f"{name}: {len(value)}" for name, value in content.items() if isinstance(value, list))
    print(f"{'PARTIAL AUTHORING CHECK' if args.partial else 'RELEASE CHECK'}: {len(failures)} errors, {len(notices)} warnings. {counts}")
    sys.exit(1 if failures or link_failures else 0)
