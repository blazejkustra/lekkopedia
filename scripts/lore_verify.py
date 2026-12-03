import json
import os
import re
import subprocess
import sys
import threading
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from archive_index import Archive
from claude_json import ask_json
from lore_describe import SYSTEM_PROMPT

BATCH_OCCURRENCES = 60
PARALLEL_CALLS = 4
USAGE_CHECK_EVERY = 20
WEEKLY_LIMIT = int(os.environ.get("LORE_WEEKLY_LIMIT", "60"))
SNIPPET_CHARS = 450

INSTRUCTIONS = """Sprawdzasz trafność wystąpień haseł lore. Dla każdego hasła masz nazwę, aliasy, opis i listę wystąpień (fragment automatycznej transkrypcji z okolic znacznika czasu lub notatka z konspektu).

Wystąpienie jest TRAFNE tylko wtedy, gdy fragment naprawdę dotyczy tego żartu lub tematu. Odrzuć przypadkowe zbieżności słów (np. hasło "Bada OS", a fragment mówi "policja bada sprawę") i wystąpienia innego żartu, który przypadkiem wpadł do hasła.

Zwróć obiekt JSON: {"<id hasła>": [numery trafnych wystąpień], ...}. Uwzględnij każde hasło, także z pustą listą.

HASŁA:
"""


class UsageGuard:
    def __init__(self, workdir):
        self.workdir = workdir
        self.calls = 0
        self.lock = threading.Lock()
        self.stopped = threading.Event()

    def weekly_used(self):
        completed = subprocess.run(["claude", "-p", "/usage", "--output-format", "json"], capture_output=True, text=True, cwd=self.workdir, stdin=subprocess.DEVNULL)
        match = re.search(r"Current week \(all models\): (\d+)% used", json.loads(completed.stdout)["result"])
        return int(match.group(1)) if match else 0

    def tick(self):
        with self.lock:
            self.calls += 1
            if self.calls % USAGE_CHECK_EVERY:
                return
        used = self.weekly_used()
        print(f"weekly usage {used}%", flush=True)
        if used >= WEEKLY_LIMIT:
            self.stopped.set()


def occurrence_line(archive, number, occurrence):
    if occurrence["source"] == "outline":
        context = f"konspekt: {occurrence['text'][:200]} | transkrypcja: {archive.snippet(occurrence['videoId'], occurrence['startSeconds'], 1, 2)[:250]}"
    else:
        context = archive.snippet(occurrence["videoId"], occurrence["startSeconds"], 0, 2)[:SNIPPET_CHARS]
    return f"  {number}. [{archive.date(occurrence['videoId'])}] {context}"


def verdict_key(entry):
    return f"{entry['kind']}:{entry['name']}"


def counted_names(lore_dir):
    verdicts = json.loads((lore_dir / "catchphrases.json").read_text(encoding="utf-8"))
    variants = json.loads((lore_dir / "phrase_variants.json").read_text(encoding="utf-8"))
    return {name for name, is_catchphrase in verdicts.items() if is_catchphrase} | set(variants)


def outlines_only(entry, description, overrides):
    if entry["name"] in overrides["drop"]:
        return True
    return bool(description.get("commonPhrase")) and entry["name"] not in overrides["trustTranscript"]


def work_items(built, descriptions, verdicts, skipped, overrides):
    items = []
    for entry in built:
        description = descriptions.get(entry["name"], {})
        if entry["kind"] == "joke" and description.get("name", entry["name"]) in skipped:
            continue
        if outlines_only(entry, description, overrides):
            continue
        decided = verdicts.get(verdict_key(entry), {})
        pending = [(i, o) for i, o in enumerate(entry["occurrences"]) if o["videoId"] not in decided]
        for start in range(0, len(pending), BATCH_OCCURRENCES):
            items.append((entry, descriptions.get(entry["name"], {}).get("description", ""), pending[start:start + BATCH_OCCURRENCES]))
    return items


def batches_of(items):
    batches, current, size = [], [], 0
    for item in items:
        if current and size + len(item[2]) > BATCH_OCCURRENCES:
            batches.append(current)
            current, size = [], 0
        current.append(item)
        size += len(item[2])
    return batches + ([current] if current else [])


def verify_batch(archive, batch, workdir):
    parts = []
    for entry_id, (entry, description, occurrences) in enumerate(batch):
        lines = "\n".join(occurrence_line(archive, number, occurrence) for number, occurrence in occurrences)
        parts.append(f"### [{entry_id}] {entry['name']} (aliasy: {', '.join(entry['aliases'])})\nopis: {description}\n{lines}")
    result = ask_json(INSTRUCTIONS + "\n\n".join(parts), SYSTEM_PROMPT, workdir)
    decisions = {}
    for entry_id, (entry, _, occurrences) in enumerate(batch):
        kept = set(result.get(str(entry_id), []))
        decisions.setdefault(verdict_key(entry), {}).update({o["videoId"]: number in kept for number, o in occurrences})
    return decisions


def main():
    root, workdir = Path(sys.argv[1]), Path(sys.argv[2])
    archive = Archive(root)
    lore_dir = root / "meta" / "lore"
    path = lore_dir / "verified.json"
    verdicts = json.loads(path.read_text(encoding="utf-8")) if path.exists() else {}
    overrides = json.loads((lore_dir / "overrides.json").read_text(encoding="utf-8"))
    guard = UsageGuard(workdir)
    lock = threading.Lock()

    def run(batch):
        if guard.stopped.is_set():
            return
        try:
            decisions = verify_batch(archive, batch, workdir)
        except RuntimeError as error:
            print(f"batch failed: {error}", flush=True)
            return
        with lock:
            for name, verdict in decisions.items():
                verdicts.setdefault(name, {}).update(verdict)
            path.write_text(json.dumps(verdicts, ensure_ascii=False, indent=1), encoding="utf-8")
        guard.tick()

    for kind in ("jokes", "topics"):
        built = json.loads((lore_dir / f"{kind}_built.json").read_text(encoding="utf-8"))
        descriptions = json.loads((lore_dir / f"{kind}_descriptions.json").read_text(encoding="utf-8"))
        batches = batches_of(work_items(built, descriptions, verdicts, counted_names(lore_dir), overrides))
        print(f"{kind}: {len(batches)} batches", flush=True)
        with ThreadPoolExecutor(max_workers=PARALLEL_CALLS) as pool:
            list(pool.map(run, batches))
    decided = sum(len(v) for v in verdicts.values())
    kept = sum(sum(v.values()) for v in verdicts.values())
    print(f"verdicts: {decided}, kept: {kept}, stopped by usage: {guard.stopped.is_set()}")


if __name__ == "__main__":
    main()
