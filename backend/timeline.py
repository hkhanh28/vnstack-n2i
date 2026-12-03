"""Build an exhibit chronology and identify years with no records."""

from collections import defaultdict


def build_timeline(exhibits) -> dict:
    groups = defaultdict(list)
    for exhibit in exhibits:
        groups[exhibit["year"]].append(exhibit)
    years = sorted(groups)
    return {
        "years": [{"year": year, "exhibits": sorted(groups[year], key=lambda item: item["id"])}
                  for year in years],
        "gaps": [[before + 1, after - 1] for before, after in zip(years, years[1:]) if after - before > 1],
        "span": [years[0], years[-1]] if years else [],
    }


def decade_buckets(exhibits) -> list:
    """Group exhibits into calendar-aligned five-year ranges."""
    groups = defaultdict(list)
    for exhibit in exhibits:
        start = exhibit["year"] // 5 * 5
        groups[start].append(exhibit)
    return [{"start": start, "end": start + 4,
             "exhibits": sorted(groups[start], key=lambda item: (item["year"], item["id"]))}
            for start in sorted(groups)]
