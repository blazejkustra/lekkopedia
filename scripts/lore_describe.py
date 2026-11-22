import json
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from claude_json import ask_json

BATCH_SIZE = 15
PARALLEL_CALLS = 3

SYSTEM_PROMPT = (
    "Jesteś redaktorem fanowskiej encyklopedii polskiego programu \"Lekko Stronniczy\" "
    "(prowadzący: Karol Paciorek i Włodek Markowicz). Piszesz rzeczowo, krótko, po polsku. "
    "Odpowiadasz wyłącznie poprawnym JSON-em."
)

INSTRUCTIONS = """Dla każdego hasła lore poniżej napisz opis na podstawie DOWODÓW (notatki z konspektu, wątek, fragment automatycznej transkrypcji z błędami rozpoznawania mowy). Nie dopisuj faktów spoza dowodów.

Zwróć tablicę JSON, jeden obiekt na hasło, w tej samej kolejności:
{
  "id": <id hasła>,
  "name": "kanoniczna nazwa (możesz poprawić pisownię)",
  "description": "1-3 zdania: na czym polega żart lub wątek",
  "origin": "skąd się wziął, na podstawie pierwszego wystąpienia; jeśli dowody tego nie mówią, napisz dokładnie: nie wiadomo",
  "commonPhrase": true/false,  // true, jeśli aliasy to zwykłe polskie zwroty (np. "nie bój się"), więc ich wystąpienie w transkrypcji nie oznacza żartu
  "private": true/false,       // true, jeśli hasło dotyczy życia prywatnego prowadzących lub ich bliskich (rodzina, związki, zdrowie, dom)
  "drop": true/false           // true, jeśli to nie jest konkretny powracający żart ani wątek
}
Nie używaj długiego myślnika (—).

HASŁA:
"""


def describe_entry(entry_id, entry):
    lines = [f"### [{entry_id}] {entry['name']} (aliasy: {', '.join(entry['aliases'])}; odcinki: {len(entry['occurrences'])})"]
    for item in entry["evidence"]:
        episode = item["episode"]
        lines.append(
            f"- {episode.get('date', '?')} \"{episode['title']}\" @ {item['startSeconds']} s\n"
            f"  konspekt: {item['outlineNote']}\n  wątek: {item['topic']}\n  transkrypcja: {item['transcript']}"
        )
    return "\n".join(lines)


def describe_batch(batch, workdir):
    prompt = INSTRUCTIONS + "\n\n".join(describe_entry(entry_id, entry) for entry_id, entry in batch)
    return ask_json(prompt, SYSTEM_PROMPT, workdir)


def main():
    root, workdir = Path(sys.argv[1]), Path(sys.argv[2])
    source, target = root / sys.argv[3], root / sys.argv[4]
    entries = json.loads(source.read_text(encoding="utf-8"))
    done = json.loads(target.read_text(encoding="utf-8")) if target.exists() else {}
    todo = [(entry_id, entry) for entry_id, entry in enumerate(entries) if entry["name"] not in done]
    batches = [todo[index:index + BATCH_SIZE] for index in range(0, len(todo), BATCH_SIZE)]
    with ThreadPoolExecutor(max_workers=PARALLEL_CALLS) as pool:
        for batch, result in zip(batches, pool.map(lambda batch: describe_batch(batch, workdir), batches)):
            by_id = {item.get("id"): item for item in result if isinstance(item, dict)}
            for entry_id, entry in batch:
                if entry_id in by_id:
                    done[entry["name"]] = by_id[entry_id]
            target.write_text(json.dumps(done, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{len(done)} of {len(entries)} described")


if __name__ == "__main__":
    main()
