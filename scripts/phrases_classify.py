import json
import sys
from pathlib import Path

from claude_json import ask_json
from lore_describe import SYSTEM_PROMPT

INSTRUCTIONS = """Poniżej hasła lore programu (nazwa i aliasy). Do licznika powiedzonek nadają się tylko POWIEDZONKA: zwroty i frazy, które prowadzący wypowiadają (np. "Chłopa nie ma", "Rączki jak z bursztynu", "Zgadzam się z przedmówcą", "Bądźcie lekko stronniczy").
Nie nadają się: imiona i nazwiska osób, nazwy programów, firm, hoteli, miejscowości, przedmiotów, postaci ani rubryk (np. "Radek Kotarski", "Dzień Dobry TVN", "Ropczyce", "Hotel Paradise", "Pani Kasia", "Grupa na Facebooku na dziś").
Zwróć obiekt JSON {"<nazwa dokładnie jak na liście>": true/false} dla każdego hasła.

HASŁA:
"""


def main():
    root, workdir = Path(sys.argv[1]), Path(sys.argv[2])
    lore = json.loads((root / "data" / "lore.json").read_text(encoding="utf-8"))["entries"]
    jokes = sorted((e for e in lore if e["kind"] == "joke"), key=lambda e: -e["episodeCount"])
    listing = "\n".join(f"- {e['name']} (aliasy: {', '.join(e['aliases'][:4])})" for e in jokes)
    verdicts = ask_json(INSTRUCTIONS + listing, SYSTEM_PROMPT, workdir)
    path = root / "meta" / "lore" / "catchphrases.json"
    path.write_text(json.dumps(verdicts, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{sum(1 for v in verdicts.values() if v)} catchphrases of {len(verdicts)}")


if __name__ == "__main__":
    main()
