import json
import sys
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from claude_json import ask_json

BATCH_SIZE = 250
PARALLEL_CALLS = 3
SAMPLES_PER_GROUP = 8

SYSTEM_PROMPT = (
    "Jesteś redaktorem fanowskiej encyklopedii polskiego programu \"Lekko Stronniczy\" "
    "(prowadzący: Karol Paciorek i Włodek Markowicz). Odpowiadasz wyłącznie poprawnym JSON-em."
)

NAME_INSTRUCTIONS = """Poniżej grupy podobnych "powracających żartów", wyciągniętych automatycznie z konspektów odcinków. Każda grupa ma id, liczbę odcinków i przykładowe sformułowania.

Zbuduj z nich hasła lore:
- Hasło to KONKRETNY powracający żart, powiedzonko, postać, miejsce albo gag, który fan by rozpoznał (np. "Pani Kasia", "Chłopa nie ma", "Ropczyce", "Rączki jak z bursztynu").
- Połącz grupy dotyczące tego samego żartu. Jedna grupa może trafić do kilku haseł, jeśli miesza dwa żarty.
- Pomiń grupy, które są tylko ogólną kategorią albo luźnym skojarzeniem (np. "dwuznaczne żarty", "parodie programów", "żarty o Polsce").
- name: kanoniczna nazwa, tak jak mówią prowadzący lub fani, po polsku, bez cudzysłowów.
- aliases: 1-5 krótkich fraz, które naprawdę padają w programie, do wyszukiwania w transkrypcjach (bez opisów typu "żart o...").
- Nie używaj długiego myślnika (—).

Zwróć tablicę JSON: [{"name": "...", "aliases": ["..."], "groups": [<id>, ...]}]

GRUPY:
"""

TOPIC_INSTRUCTIONS = """Poniżej grupy podobnych tytułów wątków z różnych odcinków, wyciągnięte automatycznie z konspektów. Każda grupa ma id, liczbę odcinków i przykładowe tytuły.

Zbuduj z nich hasła "powracających tematów":
- Hasło to KONKRETNY temat, do którego prowadzący wracają w wielu odcinkach (np. "McDonald's", "Gołębie w Krakowie", "BMW Karola", "Wybory prezydenckie", "Grupa na Facebooku na dziś").
- Połącz grupy o tym samym temacie. Pomiń grupy podobne tylko formą (np. "X i zakończenie", "X i wstęp", "powitanie") albo zbyt ogólne ("filmy", "muzyka", "YouTube").
- name: krótka nazwa tematu po polsku. aliases: 1-3 krótkie warianty nazwy.
- Nie używaj długiego myślnika (—).

Zwróć tablicę JSON: [{"name": "...", "aliases": ["..."], "groups": [<id>, ...]}]

GRUPY:
"""

DEDUPE_INSTRUCTIONS = """Poniżej lista haseł lore (id, nazwa, aliasy, liczba odcinków), powstała w kilku partiach, więc ten sam żart może występować kilka razy pod różnymi nazwami.

Wskaż duplikaty do scalenia. Zwróć tablicę JSON: [{"keep": <id hasła, które zostaje>, "merge": [<id duplikatów>], "name": "najlepsza kanoniczna nazwa"}]. Uwzględnij tylko hasła, które trzeba scalić. Nie używaj długiego myślnika (—).

HASŁA:
"""


def describe_group(group_id, candidate):
    texts = Counter(item["text"] for item in candidate["items"])
    samples = " | ".join(text[:120] for text, _ in texts.most_common(SAMPLES_PER_GROUP))
    return f"[{group_id}] odcinki={candidate['episodeCount']}: {samples}"


def name_batch(batch, instructions, workdir):
    lines = "\n".join(describe_group(group_id, candidate) for group_id, candidate in batch)
    return ask_json(instructions + lines, SYSTEM_PROMPT, workdir)


def batches_of(items, size):
    return [items[index:index + size] for index in range(0, len(items), size)]


def episode_count(entry, candidates):
    return len({item["videoId"] for group_id in entry["groups"] for item in candidates[group_id]["items"]})


def describe_entry(entry_id, entry, candidates):
    aliases = ", ".join(entry["aliases"])
    return f"[{entry_id}] {entry['name']} (aliasy: {aliases}; odcinki={episode_count(entry, candidates)})"


def apply_merges(entries, merges):
    removed = set()
    for merge in merges:
        keep = entries[merge["keep"]]
        keep["name"] = merge.get("name") or keep["name"]
        for duplicate_id in merge["merge"]:
            if duplicate_id == merge["keep"] or duplicate_id in removed:
                continue
            duplicate = entries[duplicate_id]
            keep["aliases"] = list(dict.fromkeys(keep["aliases"] + duplicate["aliases"] + [duplicate["name"]]))
            keep["groups"] = sorted(set(keep["groups"]) | set(duplicate["groups"]))
            removed.add(duplicate_id)
    return [entry for entry_id, entry in enumerate(entries) if entry_id not in removed]


def valid_entries(entries, candidates):
    valid = []
    for entry in entries:
        groups = [g for g in entry.get("groups", []) if isinstance(g, int) and 0 <= g < len(candidates)]
        if entry.get("name") and groups:
            valid.append({"name": entry["name"].strip(), "aliases": entry.get("aliases", []), "groups": groups})
    return valid


def main():
    root = Path(sys.argv[1])
    workdir = Path(sys.argv[2])
    mode = sys.argv[3]
    min_episodes = int(sys.argv[4]) if len(sys.argv) > 4 else 2
    instructions = TOPIC_INSTRUCTIONS if mode == "topics" else NAME_INSTRUCTIONS
    lore_dir = root / "meta" / "lore"
    candidates = json.loads((lore_dir / f"{mode}_candidates.json").read_text(encoding="utf-8"))
    eligible = [(group_id, c) for group_id, c in enumerate(candidates) if c["episodeCount"] >= min_episodes]
    batches = batches_of(eligible, BATCH_SIZE)
    with ThreadPoolExecutor(max_workers=PARALLEL_CALLS) as pool:
        results = list(pool.map(lambda batch: name_batch(batch, instructions, workdir), batches))
    entries = valid_entries([entry for result in results for entry in result], candidates)
    (lore_dir / f"{mode}_entries_raw.json").write_text(json.dumps(entries, ensure_ascii=False, indent=1), encoding="utf-8")
    listing = "\n".join(describe_entry(entry_id, entry, candidates) for entry_id, entry in enumerate(entries))
    merges = ask_json(DEDUPE_INSTRUCTIONS + listing, SYSTEM_PROMPT, workdir)
    merged = apply_merges(entries, merges)
    (lore_dir / f"{mode}_entries.json").write_text(json.dumps(merged, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{len(entries)} named entries, {len(merged)} after dedupe")


if __name__ == "__main__":
    main()
