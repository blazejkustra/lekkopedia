import json
import re
import sys
from collections import Counter
from datetime import date
from pathlib import Path

from archive_index import Archive, fold
from transcript_fixes import load_fixer

TIER_FLOORS = [(31, 5), (16, 4), (8, 3), (4, 2), (2, 1)]
MIN_EPISODES = {"joke": 2, "topic": 4}
TOP_PHRASES = 30
COUNTER_SHARE = 0.8
PHRASE_CANDIDATES = 120
ISOLATED_GAP_DAYS = 730
ISOLATED_MAX_COUNT = 3
ISOLATED_MAX_SHARE = 0.15
MIN_GAP_DAYS = 40
RECENT_DAYS = 365
CLASSIC_DAYS = 3 * 365
HOME_WEIGHTS = {"recent": 3.0, "lastThreeYears": 1.0, "allTime": 0.25}
GAPS_SINCE = "2019-08-06"


def slugify(text):
    return re.sub(r"[^a-z0-9]+", "-", fold(text)).strip("-")


def tier_of(episode_count):
    return next(tier for floor, tier in TIER_FLOORS if episode_count >= floor)


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def write(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


def keep_entry(entry, description, overrides):
    names = {entry["name"], description.get("name", entry["name"])}
    dropped_topic = entry["kind"] == "topic" and names & set(overrides.get("dropTopics", []))
    if names & set(overrides["drop"]) or dropped_topic or description.get("drop"):
        return False
    return not description.get("private") or bool(names & set(overrides["keep"]))


def isolated_prefix_length(archive, occurrences):
    dates = [date.fromisoformat(archive.date(o["videoId"])) for o in occurrences]
    for index in range(1, len(dates)):
        if (dates[index] - dates[index - 1]).days > ISOLATED_GAP_DAYS:
            small = index <= ISOLATED_MAX_COUNT and index <= len(dates) * ISOLATED_MAX_SHARE
            return index if small else 0
    return 0


def without_isolated_start(archive, occurrences):
    cut = isolated_prefix_length(archive, occurrences)
    while cut:
        occurrences = occurrences[cut:]
        cut = isolated_prefix_length(archive, occurrences)
    return occurrences


def verified_occurrences(entry, verdicts, overrides):
    if entry["name"] in overrides.get("handVerified", []):
        return entry["occurrences"]
    decided = verdicts.get(f"{entry['kind']}:{entry['name']}", {})
    return [o for o in entry["occurrences"] if decided.get(o["videoId"], not decided and o["source"] == "outline")]


def mention_count(occurrences):
    return sum(o.get("mentions", 1) for o in occurrences)


def counted_by_counter(entry, name, description, overrides, counter):
    if entry["kind"] != "joke":
        return False
    if name in counter.variants:
        return True
    trusted = not description.get("commonPhrase") or entry["name"] in overrides["trustTranscript"]
    return counter.is_catchphrase(name) and trusted


def entry_occurrences(archive, entry, name, aliases, description, verdicts, overrides, counter):
    verified = without_isolated_start(archive, verified_occurrences(entry, verdicts, overrides))
    found = counter.hits({"name": name, "aliases": aliases}) if counted_by_counter(entry, name, description, overrides, counter) else None
    preferred = name in counter.variants or (found and len(found[1]) >= COUNTER_SHARE * len(verified))
    if found and preferred:
        occurrences = counter_occurrences(archive, found[1])
        return occurrences, mention_count(occurrences), True
    return verified, mention_count(verified), False


def lore_entries(archive, lore_dir, kind, overrides, counter):
    built = read(lore_dir / f"{kind}s_built.json")
    descriptions = read(lore_dir / f"{kind}s_descriptions.json")
    verdicts_path = lore_dir / "verified.json"
    verdicts = read(verdicts_path) if verdicts_path.exists() else {}
    entries, seen_names = [], set()
    for entry in built:
        description = descriptions.get(entry["name"], {})
        if entry["name"] in seen_names or not keep_entry(entry, description, overrides):
            continue
        seen_names.add(entry["name"])
        name = description.get("name") or entry["name"]
        aliases = [a for a in entry["aliases"] if a != entry["name"]]
        occurrences, count, from_counter = entry_occurrences(archive, entry, name, aliases, description, verdicts, overrides, counter)
        common = not from_counter and bool(description.get("commonPhrase")) and entry["name"] not in overrides["trustTranscript"]
        if common and entry.get("seed"):
            continue
        if common:
            occurrences = [o for o in occurrences if o["source"] == "outline"]
            count = len(occurrences)
        if len(occurrences) < MIN_EPISODES[kind]:
            continue
        entries.append({
            "name": name,
            "aliases": aliases,
            "kind": kind,
            "description": description.get("description") or "nie wiadomo",
            "origin": description.get("origin") or "nie wiadomo",
            "count": max(count, len(occurrences)),
            "occurrences": occurrences,
            "commonPhrase": common,
            "fromCounter": from_counter,
        })
    entries.sort(key=lambda e: (-len(e["occurrences"]), -e["count"], e["name"]))
    return entries


def apply_entry_override(archive, entry, override):
    since = override.get("since", "")
    occurrences = [o for o in entry["occurrences"] if archive.date(o["videoId"]) >= since]
    first = override.get("first")
    if first:
        occurrences = [o for o in occurrences if o["videoId"] != first["videoId"]]
        occurrences.insert(0, {"videoId": first["videoId"], "startSeconds": first["startSeconds"], "text": entry["name"], "source": "outline"})
    entry["occurrences"] = sorted(occurrences, key=lambda o: (archive.date(o["videoId"]), o["videoId"]))
    if since:
        entry["count"] = mention_count(occurrences)
    for field in ("description", "origin"):
        entry[field] = override.get(field, entry[field])


def unique_slug(name, kind, taken):
    base = slugify(name) or "haslo"
    slug = base if base not in taken else f"{base}-temat" if kind == "topic" else f"{base}-2"
    while slug in taken:
        slug += "-x"
    taken.add(slug)
    return slug


def latest_archive_date(archive):
    return max(row["date"] for row in archive.episodes.values() if row.get("date"))


def days_before(latest, day):
    return (date.fromisoformat(latest) - date.fromisoformat(day)).days


def recency(archive, occurrences, latest):
    ages = [days_before(latest, archive.date(o["videoId"])) for o in occurrences]
    recent = sum(1 for age in ages if age <= RECENT_DAYS)
    three_years = sum(1 for age in ages if age <= CLASSIC_DAYS)
    score = HOME_WEIGHTS["recent"] * recent + HOME_WEIGHTS["lastThreeYears"] * three_years + HOME_WEIGHTS["allTime"] * len(ages)
    return recent, score


def assign_home_ranks(entries):
    for kind in ("joke", "topic"):
        ranked = sorted((e for e in entries if e["kind"] == kind), key=lambda e: (-e.pop("homeScore"), e["rank"]))
        for home_rank, entry in enumerate(ranked, start=1):
            entry["homeRank"] = home_rank


def merge_duplicate_topics(jokes, topics):
    jokes_by_name = {fold(entry["name"]): entry for entry in jokes}
    remaining = []
    for topic in topics:
        joke = jokes_by_name.get(fold(topic["name"]))
        if joke is None:
            remaining.append(topic)
            continue
        joke["mergedTopic"] = True
        if joke["fromCounter"]:
            continue
        known = {o["videoId"] for o in joke["occurrences"]}
        extra = [o for o in topic["occurrences"] if o["videoId"] not in known]
        joke["occurrences"] = joke["occurrences"] + extra
        joke["count"] += mention_count(extra)
    return remaining


def entries_by_kind(archive, lore_dir, overrides, counter):
    jokes = lore_entries(archive, lore_dir, "joke", overrides, counter)
    topics = merge_duplicate_topics(jokes, lore_entries(archive, lore_dir, "topic", overrides, counter))
    for entry in jokes:
        entry["occurrences"].sort(key=lambda o: (archive.date(o["videoId"]), o["videoId"]))
    return {"joke": jokes, "topic": topics}


def fixed_aliases(fixer, entry):
    known = {entry["name"], *entry["aliases"]}
    fixed = [(alias, fixer.fix(alias)) for alias in entry["aliases"]]
    return [right for wrong, right in fixed if right == wrong or right not in known]


def export_lore(archive, root, fixer, counter):
    lore_dir = root / "meta" / "lore"
    overrides = read(lore_dir / "overrides.json")
    taken = set()
    latest = latest_archive_date(archive)
    entries, occurrences, phrase_sources = [], [], []
    grouped = entries_by_kind(archive, lore_dir, overrides, counter)
    for kind in ("joke", "topic"):
        kind_entries = grouped[kind]
        for entry in kind_entries:
            if entry["name"] in overrides.get("entries", {}):
                apply_entry_override(archive, entry, overrides["entries"][entry["name"]])
        kind_entries.sort(key=lambda e: (-len(e["occurrences"]), -e["count"], e["name"]))
        for rank, entry in enumerate(kind_entries, start=1):
            slug = unique_slug(entry["name"], kind, taken)
            entry["slug"] = slug
            first, last = entry["occurrences"][0], entry["occurrences"][-1]
            recent_count, home_score = recency(archive, entry["occurrences"], latest)
            entries.append({
                "slug": slug,
                "name": entry["name"],
                "aliases": fixed_aliases(fixer, entry),
                "kind": kind,
                "description": entry["description"],
                "origin": entry["origin"],
                "tier": tier_of(len(entry["occurrences"])),
                "count": entry["count"],
                "episodeCount": len(entry["occurrences"]),
                "rank": rank,
                "first": {"episode": archive.ref(first["videoId"]), "startSeconds": first["startSeconds"]},
                "lastSeen": {"episode": archive.ref(last["videoId"]), "startSeconds": last["startSeconds"]},
                "recentCount": recent_count,
                "homeScore": home_score,
            })
            if kind == "joke" and not entry["commonPhrase"] and len(phrase_sources) < PHRASE_CANDIDATES:
                phrase_sources.append(entry)
            for occurrence in entry["occurrences"]:
                occurrences.append({
                    "entrySlug": slug,
                    "videoId": occurrence["videoId"],
                    "episode": archive.ref(occurrence["videoId"]),
                    "date": archive.date(occurrence["videoId"]),
                    "startSeconds": occurrence["startSeconds"],
                    "text": fixer.fix(occurrence["text"]),
                })
    assign_home_ranks(entries)
    redirects = [{"fromSlug": old, "toSlug": new} for old, new in overrides.get("slugRedirects", {}).items()]
    redirects += [{"fromSlug": f"{entry['slug']}-temat", "toSlug": entry["slug"]} for entry in grouped["joke"] if entry.get("mergedTopic")]
    write(root / "data" / "lore.json", {"entries": entries, "occurrences": occurrences, "redirects": redirects})
    return entries, phrase_sources


def hit_count(pair):
    return sum(len(segments) for segments in pair[1].values())


def person_names(root):
    people = read(root / "data" / "people.json")
    return {fold(name) for person in people for name in [person["name"], *person["aliases"]]}


def best_phrase(archive, entry, people):
    options = [alias for alias in [entry["name"], *entry["aliases"]] if len(alias.split()) >= 2 and fold(alias) not in people]
    scored = [(alias, archive.phrase_hits(alias)) for alias in options]
    scored = [(alias, hits) for alias, hits in scored if hits]
    if not scored:
        return None
    best = max(scored, key=hit_count)
    named = next((pair for pair in scored if pair[0] == entry["name"]), None)
    return named if named and hit_count(named) * 2 >= hit_count(best) else best


def without_overlaps(spans):
    kept = []
    for start, end in sorted(spans):
        if not kept or start >= kept[-1][1]:
            kept.append((start, end))
    return kept


def variant_hits(archive, patterns):
    spans = {}
    for pattern in patterns:
        for video_id, found in archive.pattern_spans(pattern["regex"], pattern.get("lastSeconds")).items():
            spans.setdefault(video_id, []).extend(found)
    return {
        video_id: [archive.segment_at(video_id, start) for start, _ in without_overlaps(found)]
        for video_id, found in spans.items()
    }


def phrase_for(archive, entry, people, variants):
    variant = variants.get(entry["name"])
    if variant:
        return variant.get("label", entry["name"]), variant_hits(archive, variant["patterns"])
    return best_phrase(archive, entry, people)


class CatchphraseCounter:
    def __init__(self, archive, root):
        lore_dir = root / "meta" / "lore"
        self.archive = archive
        self.people = person_names(root)
        self.variants = read(lore_dir / "phrase_variants.json")
        self.verdicts = read(lore_dir / "catchphrases.json")
        self.cache = {}

    def is_catchphrase(self, name):
        return bool(self.verdicts.get(name)) or name in self.variants

    def hits(self, entry):
        if entry["name"] not in self.cache:
            self.cache[entry["name"]] = phrase_for(self.archive, entry, self.people, self.variants)
        return self.cache[entry["name"]]


def counter_occurrences(archive, hits):
    occurrences = [
        {"videoId": video_id, "startSeconds": round(segments[0]["start_seconds"]), "text": segments[0]["text"][:400], "source": "transcript", "mentions": len(segments)}
        for video_id, segments in hits.items()
    ]
    return sorted(occurrences, key=lambda o: (archive.date(o["videoId"]), o["videoId"]))


def export_phrases(archive, root, lore, counter):
    rows = []
    for entry in [entry for entry in lore if counter.is_catchphrase(entry["name"])]:
        found = counter.hits(entry)
        if not found:
            continue
        phrase, hits = found
        by_year = Counter()
        for video_id, segments in hits.items():
            by_year[int(archive.date(video_id)[:4])] += len(segments)
        rows.append({
            "slug": entry["slug"],
            "phrase": phrase,
            "count": sum(by_year.values()),
            "episodeCount": len(hits),
            "byYear": [{"year": year, "count": count} for year, count in sorted(by_year.items())],
        })
    rows.sort(key=lambda row: -row["count"])
    for rank, row in enumerate(rows[:TOP_PHRASES], start=1):
        row["rank"] = rank
    write(root / "data" / "phrases.json", rows[:TOP_PHRASES])
    return rows[:TOP_PHRASES]


def event(archive, day, kind, title, description, video_id=None, end=None, uncertain=False, moments=()):
    row = {"date": day, "kind": kind, "title": title, "description": description, "uncertain": uncertain}
    if end:
        row["endDate"] = end
    if video_id:
        row["episode"] = archive.ref(video_id)
    if moments:
        row["moments"] = [{"episode": archive.ref(video_id), "startSeconds": seconds} for video_id, seconds in moments]
    return row


def publication_gaps(archive):
    dated = sorted((row["date"], video_id) for video_id, row in archive.episodes.items() if row.get("date"))
    gaps = []
    for (previous, previous_id), (current, current_id) in zip(dated, dated[1:]):
        days = (date.fromisoformat(current) - date.fromisoformat(previous)).days
        if days >= MIN_GAP_DAYS and previous >= GAPS_SINCE:
            gaps.append((previous, current, days, current_id))
    return gaps


def export_timeline(archive, root):
    events = [
        event(archive, "2011-02-24", "start", "Pierwszy odcinek", "Na kanale ukazuje się LS #1 „Dzień Dobry”. Odcinki wychodzą niemal codziennie, a tytuły mają format „temat - LS #numer”.", "r-aZM7SceJw"),
        event(archive, "2011-02-24", "era", "Era LS #1-#1000", "Pierwsza seria programu z numeracją od #1 do #1000.", end="2015-01-04"),
        event(archive, "2013-01-25", "notable", "Odcinek #500", "Odcinek „Półmetek”, numer 500.", "VtluwBX3bu0"),
        event(archive, "2014-12-18", "notable", "Wideo „Rather Be”", "Na kanale ukazuje się wideo „Lekko Stronniczy - Rather Be”, a dwa dni później materiał zza kulis.", "Tgo4TXOhQaE"),
        event(archive, "2015-01-04", "notable", "Odcinek #1000", "„Ostatni odcinek”, numer 1000, kończy pierwszą erę programu.", "B2z2odlYaWg"),
        event(archive, "2015-03-11", "era", "Kto Wie Ten Wie", "Na kanale ukazują się odcinki programu Karola Paciorka Kto Wie Ten Wie, od 2016 roku także seria wywiadów.", "Fw01FTXrRuc", end="2017-08-08"),
        event(archive, "2015-03-11", "cast", "Karol Paciorek prowadzi kanał sam", "W tym okresie na kanale publikuje głównie Karol Paciorek.", end="2017-08-08"),
        event(
            archive, "2015-01-04", "gap", "Przerwa 2015-2019",
            "Po odcinku #1000 prowadzący trochę się poróżnili i każdy poszedł w swoją stronę. Po latach wrócili razem. "
            "Sami żartują, że zaczęli od niczego, pokłócili się, cztery lata się nie lubili i wrócili.",
            "Dm7K1i71YVg", end="2019-08-05",
            moments=[("Dm7K1i71YVg", 960), ("B2z2odlYaWg", 0), ("90J45-RXfRY", 0), ("U4c04hdne5I", 3)],
        ),
        event(archive, "2018-03-15", "notable", "Film „KONIEC”", "Ostatni film przed powrotem programu. Prowadzący mówią w nim o kanale „Karol Paciorek, wcześniej Lekko Stronniczy”.", "90J45-RXfRY"),
        event(archive, "2019-08-05", "notable", "Powrót: #1001 „Wrócili”", "Program wraca po ponad czterech latach, numeracja startuje od #1001.", "U4c04hdne5I"),
        event(archive, "2019-08-05", "era", "Era „Lekko Stronniczy #numer”", "Tytuły mają format „temat - Lekko Stronniczy #numer”.", end="2023-06-02"),
        event(archive, "2023-06-02", "notable", "Odcinek #2000", "Odcinek „KONIEC gościnnie” z udziałem m.in. Radka Kotarskiego, Dominika Bosa, Remigiusza Mroza i Dawida Myśliwca.", "Os6qZ9R9p00"),
        event(archive, "2023-09-04", "era", "Tytuły bez numerów", "Od odcinka 2001 tytuły zwykle nie zawierają numeru odcinka.", "p2RsKiNYaAQ"),
        event(archive, "2025-09-15", "notable", "Start profilu na Patronite", "Program zaczyna zbierać wsparcie widzów na Patronite."),
    ]
    for previous, current, days, video_id in publication_gaps(archive):
        title = "Przerwa wakacyjna" if previous[5:7] in ("06", "07") else "Przerwa w publikacji"
        events.append(event(archive, previous, "gap", title, f"{days} dni bez nowych odcinków.", video_id, end=current))
    events.sort(key=lambda row: (row["date"], row["kind"] != "start"))
    write(root / "data" / "timeline.json", events)
    return events


def export_quotes(archive, root, fixer):
    latest = latest_archive_date(archive)
    picked = read(root / "meta" / "quotes_picked.json")
    quotes = [
        {
            "text": fixer.fix(q["text"]),
            "episode": q["episode"],
            "startSeconds": q["startSeconds"],
            "recent": days_before(latest, archive.date(q["videoId"])) <= CLASSIC_DAYS,
        }
        for q in picked
    ]
    write(root / "data" / "quotes.json", quotes)
    return quotes


def main():
    root = Path(sys.argv[1])
    archive = Archive(root)
    fixer = load_fixer(root)
    counter = CatchphraseCounter(archive, root)
    lore, phrase_sources = export_lore(archive, root, fixer, counter)
    phrases = export_phrases(archive, root, phrase_sources, counter)
    timeline = export_timeline(archive, root)
    quotes = export_quotes(archive, root, fixer)
    jokes = sum(1 for e in lore if e["kind"] == "joke")
    print(f"lore {len(lore)} ({jokes} jokes), phrases {len(phrases)}, timeline {len(timeline)}, quotes {len(quotes)}")


if __name__ == "__main__":
    main()
