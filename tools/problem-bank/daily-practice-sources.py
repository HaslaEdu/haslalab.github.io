#!/usr/bin/env python3
"""Validate and summarize the daily-practice source handoff manifests."""

import argparse
from collections import Counter
import json
from pathlib import Path
import re
from urllib.parse import urlsplit


DEFAULT_DIRECTORY = Path(__file__).resolve().parents[2] / "docs/daily-practice/sources"
DEFAULT_NAMES = ("jee.json", "aapt.json", "ap.json")
ASSET_KINDS = {
    "question", "answer-key", "solution", "combined", "booklet",
    "archive-index", "marking-guide",
}
AP_COURSE_FILES = {
    "ap-physics-c-mechanics": {"mech", "mechanics"},
    "ap-physics-c-electricity-and-magnetism": {"em"},
}
AP_FRQ_FILE = re.compile(
    r"ap(\d{2})-(frq|sg)-physics-c-(mech(?:anics)?|em)(?:-set-(\d+))?\.pdf"
)


def required_text(entry, key, location):
    value = entry.get(key)
    if not isinstance(value, str) or not value.strip():
        raise ValueError(f"{location}: missing {key}")
    return value


def required_list(entry, key, location):
    value = entry.get(key)
    if not isinstance(value, list) or not value:
        raise ValueError(f"{location}: {key} must be a nonempty list")
    return value


def source_url(entry, location):
    value = required_text(entry, "url", location)
    parsed = urlsplit(value)
    if parsed.scheme != "https" or not parsed.hostname or parsed.username or parsed.password:
        raise ValueError(f"{location}: expected an HTTPS source URL without credentials")
    return value


def validate_ap_frq_asset(series_id, year, edition, kind, url, location):
    filename = Path(urlsplit(url).path).name.lower()
    match = AP_FRQ_FILE.fullmatch(filename)
    if match:
        file_year, file_kind, course, file_set = match.groups()
        expected_edition = f"frq-set-{file_set}" if file_set else "frq"
        expected_kind = "question" if file_kind == "frq" else "marking-guide"
        if (year == 2000 + int(file_year) and edition == expected_edition
                and kind == expected_kind and course in AP_COURSE_FILES[series_id]):
            return
    elif year < 2023 and edition == "frq" and filename.endswith(".pdf"):
        legacy_year = str(year) in filename or filename.startswith(f"ap{year % 100:02d}_")
        legacy_course = bool(re.search(
            r"physics[-_]c[-_]?mech" if "mech" in AP_COURSE_FILES[series_id]
            else r"physics[-_]c[-_]?(?:e[-_]?m|elec[-_]mag|electricity)", filename
        ))
        is_question = "free-response-questions" in filename or "-frq-" in filename
        is_marking_guide = "scoring-guidelines" in filename or filename.endswith("_sg.pdf")
        if legacy_year and legacy_course and ((kind == "question" and is_question)
                                               or (kind == "marking-guide" and is_marking_guide)):
            return
    raise ValueError(f"{location}: AP FRQ asset filename does not match {year} {edition} {kind}: {filename}")


def summarize_series(series, location):
    series_id = required_text(series, "id", location)
    location = f"{location}:{series_id}"
    for key in ("title", "organizer", "coverage"):
        required_text(series, key, location)
    for archive in required_list(series, "archives", location):
        source_url(archive, location)

    gaps = required_list(series, "gaps", location)
    records = required_list(series, "records", location)
    seen = set()
    years = set()
    original_years = set()
    kinds = Counter()
    urls = set()
    index_only = 0
    for record in records:
        year = record.get("year")
        if type(year) is not int or not 1900 <= year <= 2100:
            raise ValueError(f"{location}: invalid year {year!r}")
        edition = required_text(record, "edition", location)
        scope = required_text(record, "scope", location)
        identity = (year, edition, scope)
        if identity in seen or record.get("subject") not in {"physics", "mixed"}:
            raise ValueError(f"{location}: duplicate record or invalid subject in {identity!r}")
        seen.add(identity)
        years.add(year)
        record_kinds = set()
        record_urls = set()
        for asset in required_list(record, "assets", location):
            kind = asset.get("kind")
            if kind not in ASSET_KINDS:
                raise ValueError(f"{location}: unknown asset kind {kind!r} in {identity!r}")
            url = source_url(asset, location)
            if series_id in AP_COURSE_FILES and edition.startswith("frq"):
                validate_ap_frq_asset(series_id, year, edition, kind, url, location)
            if (kind, url) in record_urls:
                raise ValueError(f"{location}: repeated asset in {identity!r}")
            record_urls.add((kind, url))
            urls.add(url)
            kinds[kind] += 1
            record_kinds.add(kind)
        if series_id in AP_COURSE_FILES and edition.startswith("frq") and year >= 2023:
            if len(record_urls) != 2 or record_kinds != {"question", "marking-guide"}:
                raise ValueError(f"{location}: AP exam form {identity!r} needs matching question and marking guide PDFs")
        if record_kinds == {"archive-index"}:
            index_only += 1
        if record_kinds & {"question", "combined", "booklet"}:
            original_years.add(year)

    return series_id, {
        "years": sorted(years),
        "years_with_question_or_booklet_links": sorted(original_years),
        "records": len(records),
        "index_only_records": index_only,
        "asset_references": sum(kinds.values()),
        "unique_asset_urls": len(urls),
        "assets_by_kind": dict(sorted(kinds.items())),
        "gaps": len(gaps),
        "acquisition": series.get("acquisition", "source-list"),
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("manifests", nargs="*", type=Path)
    args = parser.parse_args()
    summaries = {}
    try:
        for path in args.manifests or [DEFAULT_DIRECTORY / name for name in DEFAULT_NAMES]:
            data = json.loads(path.read_text(encoding="utf-8"))
            if data.get("version") != 1:
                raise ValueError(f"{path}: expected manifest version 1")
            for series in required_list(data, "series", path):
                series_id, summary = summarize_series(series, path)
                if series_id in summaries:
                    raise ValueError(f"{path}: duplicate series ID {series_id!r}")
                summaries[series_id] = summary
    except (OSError, AttributeError, TypeError, ValueError) as exc:
        parser.exit(1, f"{exc}\n")
    print(json.dumps(summaries, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
