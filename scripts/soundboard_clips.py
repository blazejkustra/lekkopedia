import json
import subprocess
import sys
import time
from pathlib import Path

from archive_index import fold

CLIPS_PER_PHRASE = 3
LEAD_MS = 250
TAIL_MS = 450
LAST_WORD_MS = 600
MIN_MS = 1000
MAX_MS = 6000
SLEEP_SECONDS = 4


def words_of(text):
    return fold(text).split()


def timed_words(subs_path):
    data = json.loads(subs_path.read_text(encoding="utf-8"))
    words = []
    for event in data.get("events", []):
        start = event.get("tStartMs", 0)
        for seg in event.get("segs", []):
            for word in words_of(seg.get("utf8", "")):
                words.append((word, start + seg.get("tOffsetMs", 0)))
    return words


def find_matches(words, phrase):
    matches = []
    for index in range(len(words) - len(phrase) + 1):
        if all(words[index + offset][0] == word for offset, word in enumerate(phrase)):
            last = index + len(phrase) - 1
            following = words[last + 1][1] if last + 1 < len(words) else words[last][1] + LAST_WORD_MS
            end = min(following, words[last][1] + LAST_WORD_MS)
            matches.append((words[index][1] - LEAD_MS, end + TAIL_MS))
    return matches


def load_subtitles(subs_dir):
    paths = {}
    for suffix in ("pl", "pl-orig"):
        for path in subs_dir.glob(f"*.{suffix}.json3"):
            paths[path.name.split(".")[0]] = path
    return {video_id: timed_words(path) for video_id, path in paths.items()}


def spread(candidates, count):
    if len(candidates) <= count:
        return candidates
    step = (len(candidates) - 1) / (count - 1)
    return [candidates[round(index * step)] for index in range(count)]


def candidates_for(phrase_row, files, episodes):
    phrase = words_of(phrase_row["phrase"])
    found = []
    for video_id, words in files.items():
        for start, end in find_matches(words, phrase):
            if MIN_MS <= end - start <= MAX_MS:
                found.append({"videoId": video_id, "startMs": max(start, 0), "endMs": end, "date": episodes[video_id]["date"] or ""})
    found.sort(key=lambda clip: clip["date"])
    return spread(found, CLIPS_PER_PHRASE)


def cut_clip(clip, target):
    section = f"*{clip['startMs'] / 1000:.2f}-{clip['endMs'] / 1000:.2f}"
    command = [
        "uvx", "yt-dlp", "--quiet", "--no-warnings", "--js-runtimes", "node",
        "-f", "bestaudio", "--download-sections", section, "--force-keyframes-at-cuts",
        "-x", "--audio-format", "mp3", "--audio-quality", "5",
        "-o", str(target.with_suffix(".%(ext)s")),
        f"https://www.youtube.com/watch?v={clip['videoId']}",
    ]
    return subprocess.run(command, capture_output=True, text=True).returncode == 0 and target.exists()


def person_names(root):
    people = json.loads((root / "data" / "people.json").read_text(encoding="utf-8"))
    return {fold(name).strip() for person in people for name in [person["name"], *person["aliases"]]}


def main():
    root = Path(sys.argv[1])
    out_dir = root / "meta" / "soundboard"
    clips_dir = out_dir / "clips"
    clips_dir.mkdir(parents=True, exist_ok=True)
    episodes = {row["id"]: row for row in json.loads((root / "data" / "episodes.json").read_text(encoding="utf-8"))}
    files = load_subtitles(root / "subs")
    people = person_names(root)
    phrases = [row for row in json.loads((root / "data" / "phrases.json").read_text(encoding="utf-8")) if fold(row["phrase"]).strip() not in people]
    manifest = []
    for row in phrases:
        for number, clip in enumerate(candidates_for(row, files, episodes), start=1):
            target = clips_dir / f"{row['slug']}-{number}.mp3"
            if target.exists() or cut_clip(clip, target):
                manifest.append({**clip, "label": row["phrase"], "loreSlug": row["slug"], "file": target.name})
                print(f"ok {target.name}", flush=True)
            else:
                print(f"failed {row['slug']} {clip['videoId']}", flush=True)
            time.sleep(SLEEP_SECONDS)
    (out_dir / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{len(manifest)} clips for {len(phrases)} phrases")


if __name__ == "__main__":
    main()
