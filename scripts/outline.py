import json
import re
import subprocess
import sys
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

BATCH_CHAR_BUDGET = 100_000
PARALLEL_CALLS = 3
MODEL = "sonnet"
THROTTLE_MARKERS = ("usage limit", "rate limit", "rate_limit", "limit reached", "429")
throttled = threading.Event()

SYSTEM_PROMPT = (
    "Jesteś redaktorem fanowskiego archiwum polskiego programu internetowego "
    "\"Lekko Stronniczy\" (prowadzący: Karol Paciorek, Włodek Markowicz, później też inni). "
    "Dostajesz automatyczne napisy YouTube z kilku odcinków. Napisy zawierają błędy "
    "rozpoznawania mowy, szczególnie w nazwiskach i nazwach własnych: poprawiaj je, gdy "
    "z kontekstu jasno wynika, o kogo lub o co chodzi. Odpowiadasz wyłącznie poprawnym JSON-em."
)

INSTRUCTIONS = """Dla KAŻDEGO z poniższych odcinków przygotuj konspekt. Zwróć wyłącznie tablicę JSON (bez komentarzy, bez bloku markdown), jeden obiekt na odcinek, w tej samej kolejności:
{
  "id": "<id filmu>",
  "summary": "2-3 zdania po polsku o czym jest odcinek",
  "topics": [
    {"start_seconds": <int, początek wątku na podstawie znaczników [mm:ss]>,
     "title": "krótki tytuł wątku",
     "summary_1_sentence": "jedno zdanie",
     "tags": ["3-6 krótkich tagów, małymi literami"]}
  ],
  "people_mentioned": ["osoby wymienione z imienia/nazwiska lub pseudonimu, poprawna pisownia"],
  "running_jokes": ["powtarzające się żarty, powiedzonka, gagi; pusta lista jeśli brak"],
  "quotes": [{"start_seconds": <int>, "text": "krótki cytat, maks. ~20 słów"}]
}
Zasady: wszystko po polsku. Nowy wątek zaczyna się za każdym razem, gdy prowadzący zmieniają temat (zwykle 3-10 wątków na odcinek). quotes: maksymalnie 3. Nie wymyślaj faktów spoza napisów.

"""


def load_titles(path):
    titles = {}
    for line in path.read_text(encoding="utf-8").splitlines():
        video_id, upload_date, duration, title = line.split("|", 3)
        date = f"{upload_date[:4]}-{upload_date[4:6]}-{upload_date[6:]}"
        titles[video_id] = {"title": title, "date": date, "duration": int(duration)}
    return titles


def ordered_ids(ids_path):
    lines = ids_path.read_text().splitlines()
    return [line.split("|")[0] for line in reversed(lines) if line]


def make_batches(video_ids, transcripts_dir):
    batches, current, size = [], [], 0
    for video_id in video_ids:
        length = len((transcripts_dir / f"{video_id}.txt").read_text(encoding="utf-8"))
        if current and size + length > BATCH_CHAR_BUDGET:
            batches.append(current)
            current, size = [], 0
        current.append(video_id)
        size += length
    if current:
        batches.append(current)
    return batches


def build_prompt(batch, titles, transcripts_dir):
    parts = [INSTRUCTIONS]
    for video_id in batch:
        meta = titles[video_id]
        transcript = (transcripts_dir / f"{video_id}.txt").read_text(encoding="utf-8")
        parts.append(
            f"=== ODCINEK id={video_id} | tytuł: {meta['title']} | data: {meta['date']} ===\n{transcript}\n"
        )
    return "\n".join(parts)


def run_claude(prompt, workdir):
    command = [
        "claude", "-p",
        "--model", MODEL,
        "--output-format", "json",
        "--system-prompt", SYSTEM_PROMPT,
        "--tools", "",
        "--strict-mcp-config",
        "--disable-slash-commands",
        "--no-session-persistence",
    ]
    started = time.time()
    completed = subprocess.run(command, input=prompt, capture_output=True, text=True, cwd=workdir)
    elapsed = time.time() - started
    if completed.returncode != 0 and not completed.stdout.strip():
        raise RuntimeError(f"claude exited {completed.returncode}: {completed.stderr[:500]}")
    return json.loads(completed.stdout), elapsed


def is_throttled(response):
    text = str(response.get("result", "")).lower()
    return bool(response.get("is_error")) and any(marker in text for marker in THROTTLE_MARKERS)


def extract_json_array(text):
    text = text.strip()
    fenced = re.search(r"```(?:json)?\s*(.*?)```", text, re.DOTALL)
    if fenced:
        text = fenced.group(1).strip()
    start, end = text.find("["), text.rfind("]")
    return json.loads(text[start:end + 1])


def is_valid_outline(item):
    required = {"id", "summary", "topics", "people_mentioned", "running_jokes", "quotes"}
    if not isinstance(item, dict) or not required <= item.keys():
        return False
    for topic in item["topics"]:
        if not isinstance(topic.get("start_seconds"), int) or not topic.get("title"):
            return False
    return isinstance(item["quotes"], list) and len(item["topics"]) > 0


def usage_record(batch, attempt, response, elapsed, ok, error=None):
    usage = response.get("usage", {}) if response else {}
    return {
        "batch": batch,
        "attempt": attempt,
        "ok": ok,
        "error": error,
        "wall_seconds": round(elapsed, 1),
        "input_tokens": usage.get("input_tokens"),
        "cache_creation_input_tokens": usage.get("cache_creation_input_tokens"),
        "cache_read_input_tokens": usage.get("cache_read_input_tokens"),
        "output_tokens": usage.get("output_tokens"),
        "total_cost_usd": response.get("total_cost_usd") if response else None,
        "model_usage": response.get("modelUsage", {}) if response else {},
        "is_error": response.get("is_error") if response else None,
        "timestamp": time.strftime("%Y-%m-%dT%H:%M:%S"),
    }


def append_usage(paths, record):
    with paths["usage"].open("a", encoding="utf-8") as handle:
        handle.write(json.dumps(record, ensure_ascii=False) + "\n")


def save_outlines(items, batch, titles, outlines_dir):
    saved = []
    for item in items:
        if item.get("id") not in batch or not is_valid_outline(item):
            continue
        meta = titles[item["id"]]
        outline = {"id": item["id"], "title": meta["title"], "date": meta["date"],
                   "duration": meta["duration"], **{k: v for k, v in item.items() if k != "id"}}
        outline["quotes"] = outline["quotes"][:3]
        path = outlines_dir / f"{item['id']}.json"
        path.write_text(json.dumps(outline, ensure_ascii=False, indent=1), encoding="utf-8")
        saved.append(item["id"])
    return saved


def process_batch(batch, titles, paths):
    remaining = list(batch)
    for attempt in (1, 2):
        if throttled.is_set():
            return remaining
        prompt = build_prompt(remaining, titles, paths["transcripts"])
        response, elapsed, error = None, 0.0, None
        try:
            response, elapsed = run_claude(prompt, paths["workdir"])
            if is_throttled(response):
                throttled.set()
            items = extract_json_array(response["result"])
            saved = save_outlines(items, remaining, titles, paths["outlines"])
        except Exception as exc:
            saved, error = [], f"{type(exc).__name__}: {exc}"[:300]
            if any(marker in error.lower() for marker in THROTTLE_MARKERS):
                throttled.set()
        remaining = [vid for vid in remaining if vid not in saved]
        append_usage(paths, usage_record(batch, attempt, response, elapsed, not remaining, error))
        print(f"batch {batch[0]}..({len(batch)}) attempt {attempt}: saved {len(saved)}, left {len(remaining)}", flush=True)
        if not remaining:
            return []
    return remaining


def merge_outlines(outlines_dir, merged_path):
    merged = [json.loads(path.read_text(encoding="utf-8")) for path in outlines_dir.glob("*.json")]
    merged.sort(key=lambda outline: (outline["date"], outline["id"]))
    merged_path.write_text(json.dumps(merged, ensure_ascii=False, indent=1), encoding="utf-8")
    return len(merged)


def main():
    root = Path(sys.argv[1])
    paths = {
        "transcripts": root / "transcripts",
        "outlines": root / "outlines",
        "usage": root / "usage.jsonl",
        "workdir": Path(sys.argv[2]),
    }
    titles = load_titles(root / "meta" / "titles.txt")
    ids_path = Path(sys.argv[3]) if len(sys.argv) > 3 else root / "meta" / "first100.txt"
    video_ids = [vid for vid in ordered_ids(ids_path)
                 if (paths["transcripts"] / f"{vid}.txt").exists()]
    todo = [vid for vid in video_ids if not (paths["outlines"] / f"{vid}.json").exists()]
    batches = make_batches(todo, paths["transcripts"])
    print(f"{len(todo)} episodes to outline in {len(batches)} batches", flush=True)
    with ThreadPoolExecutor(max_workers=PARALLEL_CALLS) as pool:
        failures = list(pool.map(lambda batch: process_batch(batch, titles, paths), batches))
    failed = [vid for batch_failures in failures for vid in batch_failures]
    count = merge_outlines(paths["outlines"], root / "outlines.json")
    print(f"merged {count} outlines, failed: {failed}")
    if throttled.is_set():
        (root / "meta" / "throttled").write_text(time.strftime("%Y-%m-%dT%H:%M:%S") + "\n")
        print("stopped: claude calls throttled")


if __name__ == "__main__":
    main()
