import csv
import json
import sys
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from claude_json import ask_json

BATCH_SIZE = 60
PARALLEL_CALLS = 3
FIELDS = ["wrong", "right", "source"]

SYSTEM_PROMPT = (
    "Jesteś korektorem automatycznych napisów polskiego programu \"Lekko Stronniczy\" "
    "(prowadzący: Karol Paciorek i Włodek Markowicz). Odpowiadasz wyłącznie poprawnym JSON-em."
)

INSTRUCTIONS = """Poniżej słowa z automatycznej transkrypcji, które mogą być błędnie rozpoznanymi nazwami własnymi, z możliwymi poprawkami i przykładami użycia.

Poprawka zostanie zastosowana GLOBALNIE, w każdym miejscu, gdzie występuje to słowo. Zatwierdź ją tylko wtedy, gdy masz pewność, że:
- błędna forma nie jest poprawnym polskim słowem ani istniejącą nazwą w żadnym typowym kontekście (np. "Sanach" może być miejscownikiem rzeki San, więc odrzuć; "Pacierek" to zawsze przekręcony "Paciorek", więc zatwierdź),
- poprawka zachowuje tę samą formę gramatyczną (np. "Wodku" -> "Włodku", a nie "Włodek").
Możesz podać poprawkę spoza listy, jeśli z przykładów jasno wynika właściwa forma.

Zwróć tablicę JSON tylko z zatwierdzonymi: [{"wrong": "dokładnie jak na liście", "right": "poprawna forma"}]. Pustą tablicę, jeśli nic.

KANDYDACI:
"""


def grouped(candidates):
    groups = defaultdict(lambda: {"targets": set(), "examples": [], "count": 0})
    for row in candidates:
        group = groups[row["wrong"]]
        group["targets"].add(row["right"])
        group["examples"] = row["examples"]
        group["count"] = row["wrongCount"]
    return sorted(groups.items(), key=lambda item: -item[1]["count"])


def describe(wrong, group):
    examples = "\n    ".join(group["examples"])
    return f"- {wrong} (wystąpienia={group['count']}; możliwe: {', '.join(sorted(group['targets']))})\n    {examples}"


def review(batch, workdir):
    return ask_json(INSTRUCTIONS + "\n".join(describe(*item) for item in batch), SYSTEM_PROMPT, workdir)


def read_fixes(path):
    with path.open(encoding="utf-8") as handle:
        return list(csv.DictReader(handle, delimiter="\t"))


def write_fixes(path, rows):
    with path.open("w", encoding="utf-8", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=FIELDS, delimiter="\t", lineterminator="\n")
        writer.writeheader()
        writer.writerows(rows)


def main():
    root, workdir = Path(sys.argv[1]), Path(sys.argv[2])
    candidates = json.loads((root / "meta" / "fixes" / "candidates.json").read_text(encoding="utf-8"))
    groups = grouped(candidates)
    batches = [groups[i:i + BATCH_SIZE] for i in range(0, len(groups), BATCH_SIZE)]
    with ThreadPoolExecutor(max_workers=PARALLEL_CALLS) as pool:
        approved = [row for result in pool.map(lambda batch: review(batch, workdir), batches) for row in result]
    path = root / "data" / "transcript_fixes.tsv"
    rows = read_fixes(path)
    rejected_path = root / "meta" / "fixes" / "rejected.txt"
    rejected = set(rejected_path.read_text(encoding="utf-8").split()) if rejected_path.exists() else set()
    known = {row["wrong"] for row in rows} | rejected
    added = 0
    for row in approved:
        wrong, right = row.get("wrong", "").strip(), row.get("right", "").strip()
        if wrong and right and wrong != right and wrong not in known:
            rows.append({"wrong": wrong, "right": right, "source": "reviewed"})
            known.add(wrong)
            added += 1
    write_fixes(path, rows)
    print(f"{len(groups)} candidate words, {added} fixes added, {len(rows)} in dictionary")


if __name__ == "__main__":
    main()
