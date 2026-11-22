import json
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from claude_json import ask_json

BATCH_SIZE = 50
PARALLEL_CALLS = 3

SYSTEM_PROMPT = (
    "Jesteś redaktorem fanowskiej encyklopedii polskiego programu \"Lekko Stronniczy\" "
    "(prowadzący: Karol Paciorek i Włodek Markowicz). Odpowiadasz wyłącznie poprawnym JSON-em."
)

INSTRUCTIONS = """Poniżej słowa (rdzenie nazw własnych) i frazy, które często wracają w automatycznych transkrypcjach odcinków, z liczbą odcinków, liczbą odcinków z ostatnich 2 lat i przykładami.

Wybierz tylko te, które są POWRACAJĄCYM ŻARTEM albo motywem programu: przezwisko, miejsce, z którego prowadzący się nabijają (np. "Wieliczka", bo Karol żartuje, że Włodek tam mieszka), powiedzonko, stała postać lub gag.
Pomiń zwykłe słowa i zwroty, nazwy krajów, firm i miast wspominane tylko informacyjnie, zwykłe powitania i pożegnania (np. "trzymajcie się", "dziękujemy za oglądanie"), imiona w wołaczu ("Karolu", "Włodku") i błędy rozpoznawania mowy.

Dla każdego wybranego zwróć:
{"name": "kanoniczna nazwa po polsku", "aliases": ["2-6 form do wyszukiwania w transkrypcjach, w tym odmiany, np. Wieliczka, Wieliczce, Wieliczki, z Wieliczki"], "why": "jedno zdanie, na czym polega żart, tylko jeśli wynika z przykładów; inaczej: nie wiadomo"}
Nie używaj długiego myślnika (—). Zwróć tablicę JSON (może być pusta).

KANDYDACI:
"""


def describe(row):
    examples = "\n    ".join(example for example in row["examples"] if example)
    return f"- {row['term']} (odcinki={row['episodes']}, ostatnie 2 lata={row['recent']})\n    {examples}"


def pick(batch, workdir):
    return ask_json(INSTRUCTIONS + "\n".join(describe(row) for row in batch), SYSTEM_PROMPT, workdir)


def main():
    root, workdir = Path(sys.argv[1]), Path(sys.argv[2])
    lore_dir = root / "meta" / "lore"
    rows = json.loads((lore_dir / "recall_candidates.json").read_text(encoding="utf-8"))
    batches = [rows[index:index + BATCH_SIZE] for index in range(0, len(rows), BATCH_SIZE)]
    with ThreadPoolExecutor(max_workers=PARALLEL_CALLS) as pool:
        picked = [entry for result in pool.map(lambda batch: pick(batch, workdir), batches) for entry in result]
    seeds = [
        {"name": entry["name"], "aliases": entry.get("aliases", []), "why": entry.get("why", ""), "trust": True}
        for entry in picked
        if entry.get("name")
    ]
    (lore_dir / "recall_seeds.json").write_text(json.dumps(seeds, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{len(rows)} candidates, {len(seeds)} picked")


if __name__ == "__main__":
    main()
