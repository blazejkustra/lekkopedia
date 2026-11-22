import json
import re
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from claude_json import ask_json
from lore_describe import SYSTEM_PROMPT, describe_entry

BATCH_SIZE = 15
PARALLEL_CALLS = 3
UNKNOWN = "nie wiadomo"
META_TALK = re.compile(
    r"nie wiadomo|nie wyjaśnia|dowod|fragment|nie wynika|nie mówi|nie podaj|brak informacji|nie jest jasne"
    r"|trudno powiedzieć|w dostępnych|przykład|nie pokazuj|transkrypc|konspekt|aliasy|materiał",
    re.IGNORECASE,
)

REWRITE_INSTRUCTIONS = """Popraw opisy haseł lore. Obecne opisy mówią o materiałach źródłowych ("fragmenty nie pokazują", "dowody nie wyjaśniają", "aliasy wskazują"). Czytelnik encyklopedii tego nie potrzebuje.

Zasady:
- description: 1-2 zdania o tym, co dzieje się w programie, na podstawie dowodów poniżej. Bez słów o źródłach, fragmentach, transkrypcjach, konspektach, aliasach ani o tym, czego nie wiadomo. Jeśli dowody mówią mało, napisz jedno krótkie zdanie o tym, co pewne.
- origin: konkretnie, kiedy i w jakiej sytuacji żart pojawił się po raz pierwszy (data, odcinek, co się działo). Jeśli dowody tego nie mówią, napisz dokładnie: nie wiadomo
- Nie wymyślaj faktów. Nie używaj długiego myślnika (—).

Zwróć tablicę JSON: [{"id": <id>, "description": "...", "origin": "..."}]

HASŁA (z obecnym opisem):
"""

BROAD_INSTRUCTIONS = """Poniżej hasła "powracających tematów" programu (nazwa, aliasy, liczba odcinków). Wskaż hasła zbyt ogólne, czyli całe kategorie zamiast konkretnego, rozpoznawalnego tematu (np. "Reklamy", "Alkohol", "Filmy", "Muzyka", "Polityka"). Konkretne tematy zostają (np. "BMW", "McDonald's", "Wybory prezydenckie 2025", "Gołębie w Krakowie").
Zwróć tablicę JSON z nazwami zbyt ogólnych haseł, dokładnie jak na liście.

HASŁA:
"""


def needs_rewrite(description):
    origin = description.get("origin", "").strip()
    return bool(META_TALK.search(description.get("description", ""))) or (origin != UNKNOWN and bool(META_TALK.search(origin)))


def describe_for_rewrite(entry_id, entry, description):
    current = f"\n  obecny opis: {description.get('description', '')}\n  obecne pochodzenie: {description.get('origin', '')}"
    return describe_entry(entry_id, entry) + current


def rewrite_batch(batch, workdir):
    prompt = REWRITE_INSTRUCTIONS + "\n\n".join(describe_for_rewrite(*item) for item in batch)
    return ask_json(prompt, SYSTEM_PROMPT, workdir)


def rewrite(root, workdir, kind):
    lore_dir = root / "meta" / "lore"
    built = json.loads((lore_dir / f"{kind}_built.json").read_text(encoding="utf-8"))
    path = lore_dir / f"{kind}_descriptions.json"
    descriptions = json.loads(path.read_text(encoding="utf-8"))
    todo = [(i, e, descriptions[e["name"]]) for i, e in enumerate(built) if e["name"] in descriptions and needs_rewrite(descriptions[e["name"]])]
    batches = [todo[i:i + BATCH_SIZE] for i in range(0, len(todo), BATCH_SIZE)]
    with ThreadPoolExecutor(max_workers=PARALLEL_CALLS) as pool:
        for batch, result in zip(batches, pool.map(lambda batch: rewrite_batch(batch, workdir), batches)):
            by_id = {item.get("id"): item for item in result if isinstance(item, dict)}
            for entry_id, entry, description in batch:
                fixed = by_id.get(entry_id)
                if fixed:
                    description.update(description=fixed["description"], origin=fixed["origin"] or UNKNOWN)
    path.write_text(json.dumps(descriptions, ensure_ascii=False, indent=1), encoding="utf-8")
    left = sum(1 for d in descriptions.values() if needs_rewrite(d))
    print(f"{kind}: rewrote {len(todo)}, still flagged {left}")


def broad_topics(root, workdir):
    lore = json.loads((root / "data" / "lore.json").read_text(encoding="utf-8"))["entries"]
    topics = [e for e in lore if e["kind"] == "topic"]
    listing = "\n".join(f"- {e['name']} (aliasy: {', '.join(e['aliases'])}; odcinki={e['episodeCount']})" for e in topics)
    broad = ask_json(BROAD_INSTRUCTIONS + listing, SYSTEM_PROMPT, workdir)
    names = {e["name"] for e in topics}
    return [name for name in broad if name in names]


def main():
    root, workdir = Path(sys.argv[1]), Path(sys.argv[2])
    for kind in ("jokes", "topics"):
        rewrite(root, workdir, kind)
    overrides_path = root / "meta" / "lore" / "overrides.json"
    overrides = json.loads(overrides_path.read_text(encoding="utf-8"))
    broad = broad_topics(root, workdir)
    overrides["dropTopics"] = sorted(set(overrides.get("dropTopics", [])) | set(broad))
    overrides_path.write_text(json.dumps(overrides, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"broad topics dropped: {broad}")


if __name__ == "__main__":
    main()
