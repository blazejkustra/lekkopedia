import json
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from archive_index import Archive, fold
from claude_json import ask_json

MIN_WORDS = 3
MAX_WORDS = 22
WINDOW_SECONDS = 90
MIN_OVERLAP = 0.6
BATCH_SIZE = 700
PARALLEL_CALLS = 3

SYSTEM_PROMPT = (
    "Jesteś redaktorem fanowskiego archiwum polskiego programu \"Lekko Stronniczy\". "
    "Odpowiadasz wyłącznie poprawnym JSON-em."
)

INSTRUCTIONS = """Poniżej cytaty z odcinków (id: tekst). Wybierz około 20% najlepszych do paska z cytatami, ściany cytatów i quizu "z którego to odcinka":
- śmieszne, celne albo charakterystyczne dla prowadzących, zrozumiałe bez kontekstu,
- bez wulgaryzmów skierowanych w konkretne osoby, bez obraźliwych określeń grup, bez informacji z życia prywatnego,
- bez cytatów, które są tylko zapowiedzią tematu albo zwykłym zdaniem informacyjnym.
Zwróć tablicę JSON z id wybranych cytatów, np. [12, 40, 41].

CYTATY:
"""


def words(text):
    return fold(text).split()


def overlap(quote, window_text):
    quote_words = words(quote)
    present = set(words(window_text))
    return sum(1 for word in quote_words if word in present) / max(len(quote_words), 1)


def verified(archive, video_id, quote):
    segments = archive.segments.get(video_id, [])
    start = quote["start_seconds"]
    window = " ".join(s["text"] for s in segments if abs(s["start_seconds"] - start) <= WINDOW_SECONDS)
    return overlap(quote["text"], window) >= MIN_OVERLAP


def candidates(archive):
    rows = []
    for video_id, outline in archive.outlines.items():
        for quote in outline["quotes"]:
            text = quote["text"].strip().strip('"„”')
            count = len(text.split())
            if MIN_WORDS <= count <= MAX_WORDS and isinstance(quote.get("start_seconds"), int) and verified(archive, video_id, quote):
                rows.append({"videoId": video_id, "text": text, "startSeconds": quote["start_seconds"]})
    return rows


def pick(batch, workdir):
    lines = "\n".join(f"{index}: {row['text']}" for index, row in batch)
    chosen = ask_json(INSTRUCTIONS + lines, SYSTEM_PROMPT, workdir)
    return [index for index in chosen if isinstance(index, int)]


def main():
    root, workdir = Path(sys.argv[1]), Path(sys.argv[2])
    archive = Archive(root)
    rows = candidates(archive)
    indexed = list(enumerate(rows))
    batches = [indexed[index:index + BATCH_SIZE] for index in range(0, len(indexed), BATCH_SIZE)]
    with ThreadPoolExecutor(max_workers=PARALLEL_CALLS) as pool:
        chosen = {index for result in pool.map(lambda batch: pick(batch, workdir), batches) for index in result}
    quotes = [{**rows[index], "episode": archive.ref(rows[index]["videoId"])} for index in sorted(chosen) if index < len(rows)]
    (root / "meta" / "quotes_picked.json").write_text(json.dumps(quotes, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{len(rows)} verified candidates, {len(quotes)} picked")


if __name__ == "__main__":
    main()
