import json
import re
import sys
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from archive_index import Archive, fold
from claude_json import ask_json

HOSTS = {"Karol Paciorek", "Włodek Markowicz"}
MIN_EPISODES = 2
BATCH_SIZE = 450
PARALLEL_CALLS = 2
GUEST_WORDS = re.compile(r"\b(gość|gościem|gośćmi|gościnnie|w studiu|odwiedza studio|zaproszon)", re.IGNORECASE)
GUEST_TITLE = re.compile(r"(gość|gościnnie|KWTW wywiady)", re.IGNORECASE)

SYSTEM_PROMPT = (
    "Jesteś redaktorem fanowskiej encyklopedii polskiego programu \"Lekko Stronniczy\". "
    "Odpowiadasz wyłącznie poprawnym JSON-em."
)

INSTRUCTIONS = """Poniżej lista osób wymienionych w odcinkach (imię i nazwisko, liczba odcinków). Pisownia pochodzi z automatycznych napisów, więc są warianty tej samej osoby.

Zadanie:
- Scal warianty tej samej osoby (np. "Radek Kotarski" i "Radosław Kotarski").
- Pomiń osoby prywatne i nieznane publicznie (widzowie, znajomi, członkowie rodzin, ekipa znana tylko z imienia).
- Dla każdej osoby publicznej podaj kanoniczne imię i nazwisko oraz krótki kontekst zawodowy (3-8 słów, np. "dziennikarz i prowadzący podcastu"). Tylko publiczna działalność zawodowa, nic z życia prywatnego. Jeśli nie jesteś pewien, zostaw pusty opis.
- Nie używaj długiego myślnika (—).

Zwróć tablicę JSON: [{"name": "kanoniczne imię i nazwisko", "variants": ["warianty z listy, dokładnie jak w liście"], "description": "..."}]

OSOBY:
"""


def slugify(text):
    return re.sub(r"[^a-z0-9]+", "-", fold(text)).strip("-")


def has_surname(name):
    return len(name.split()) >= 2 and not name.lower().startswith(("pan ", "pani "))


def name_counts(archive):
    counts = Counter()
    for outline in archive.outlines.values():
        for name in set(outline["people_mentioned"]):
            counts[name.strip()] += 1
    return counts


def surname_key(name):
    return fold(name.split()[-1]).strip()


def canonicalize(names, workdir):
    ordered = sorted(names.items(), key=lambda pair: (surname_key(pair[0]), pair[0]))
    batches = [ordered[index:index + BATCH_SIZE] for index in range(0, len(ordered), BATCH_SIZE)]

    def ask(batch):
        lines = "\n".join(f"{name} ({count})" for name, count in batch)
        return ask_json(INSTRUCTIONS + lines, SYSTEM_PROMPT, workdir)

    with ThreadPoolExecutor(max_workers=PARALLEL_CALLS) as pool:
        return [person for result in pool.map(ask, batches) for person in result]


def is_guest(archive, video_id, person):
    title = archive.episodes[video_id]["title"]
    surnames = [surname_key(variant) for variant in person["variants"] if len(surname_key(variant)) >= 4]
    if GUEST_TITLE.search(title) and any(surname in fold(title) for surname in surnames):
        return True
    summary = archive.outlines.get(video_id, {}).get("summary", "")
    for sentence in re.split(r"(?<=[.!?])\s+", summary):
        if GUEST_WORDS.search(sentence) and any(variant in sentence for variant in person["variants"]):
            return True
    return False


def mention_seconds(archive, video_id, person):
    needles = [fold(variant) for variant in person["variants"]] + [f" {surname_key(person['name'])} "]
    for topic in archive.outlines.get(video_id, {}).get("topics", []):
        text = fold(f"{topic['title']} {topic.get('summary_1_sentence', '')}")
        if any(needle in text for needle in needles):
            return topic["start_seconds"]
    for segment in archive.segments.get(video_id, []):
        if any(needle in segment["folded"] for needle in needles):
            return round(segment["start_seconds"])
    return None


def appearances_for(archive, person, episodes_by_name):
    video_ids = {video_id for variant in person["variants"] for video_id in episodes_by_name.get(variant, ())}
    rows = []
    for video_id in sorted(video_ids, key=archive.date):
        if person["name"] in HOSTS:
            role, seconds = "host", None
        else:
            role = "guest" if is_guest(archive, video_id, person) else "mentioned"
            seconds = mention_seconds(archive, video_id, person)
        rows.append({"videoId": video_id, "episode": archive.ref(video_id), "date": archive.date(video_id), "role": role, "startSeconds": seconds})
    return rows


def overall_role(person, rows):
    if person["name"] in HOSTS:
        return "host"
    return "guest" if any(row["role"] == "guest" for row in rows) else "mentioned"


def episodes_by_name(archive):
    index = defaultdict(set)
    for video_id, outline in archive.outlines.items():
        for name in outline["people_mentioned"]:
            index[name.strip()].add(video_id)
    return index


def merged_people(canonical, counts):
    by_name = {}
    for person in canonical:
        variants = [v for v in person.get("variants", []) if v in counts]
        if not person.get("name") or not variants:
            continue
        current = by_name.setdefault(person["name"], {"name": person["name"], "variants": [], "description": ""})
        current["variants"] = sorted(set(current["variants"]) | set(variants))
        current["description"] = current["description"] or person.get("description", "")
    for host in HOSTS:
        by_name.setdefault(host, {"name": host, "variants": [host], "description": "prowadzący Lekko Stronniczego"})
    return list(by_name.values())


def main():
    root, workdir = Path(sys.argv[1]), Path(sys.argv[2])
    archive = Archive(root)
    counts = name_counts(archive)
    eligible = {name: count for name, count in counts.items() if count >= MIN_EPISODES and has_surname(name)}
    cache = root / "meta" / "people" / "canonical.json"
    cache.parent.mkdir(parents=True, exist_ok=True)
    if not cache.exists():
        cache.write_text(json.dumps(canonicalize(eligible, workdir), ensure_ascii=False, indent=1), encoding="utf-8")
    canonical = json.loads(cache.read_text(encoding="utf-8"))
    index = episodes_by_name(archive)
    overrides = json.loads((root / "meta" / "people" / "overrides.json").read_text(encoding="utf-8"))
    people = []
    for person in merged_people(canonical, counts):
        rows = appearances_for(archive, person, index)
        if len(rows) < MIN_EPISODES:
            continue
        aliases = [variant for variant in person["variants"] if variant != person["name"]]
        people.append({
            "slug": slugify(person["name"]),
            "name": person["name"],
            "aliases": aliases,
            "role": overall_role(person, rows),
            "description": overrides.get(person["name"]) or person["description"] or None,
            "episodeCount": len(rows),
            "firstDate": rows[0]["date"],
            "lastDate": rows[-1]["date"],
            "appearances": rows,
        })
    people.sort(key=lambda person: -person["episodeCount"])
    (root / "data" / "people.json").write_text(json.dumps(people, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{len(people)} people, {sum(1 for p in people if p['role'] == 'guest')} guests")


if __name__ == "__main__":
    main()
