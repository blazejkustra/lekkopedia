import json
import math
import subprocess
import sys
import tempfile
from difflib import SequenceMatcher
from pathlib import Path

from archive_index import fold

MODEL = Path.home() / ".cache" / "whisper-cpp" / "ggml-large-v3-turbo.bin"
MAX_TRIES = 8
WINDOW_BEFORE_MS = 6000
WINDOW_AFTER_MS = 6000
LEAD_MS = 80
TAIL_MS = 160
MIN_MS = 500
MAX_MS = 6500
FADE_IN = 0.01
FADE_OUT = 0.03
WORD_SIMILARITY = 0.7


def words_of(text):
    return fold(text).split()


def timed_words(path):
    data = json.loads(path.read_text(encoding="utf-8"))
    words = []
    for event in data.get("events", []):
        start = event.get("tStartMs", 0)
        for seg in event.get("segs", []):
            for word in words_of(seg.get("utf8", "")):
                words.append((word, start + seg.get("tOffsetMs", 0)))
    return words


def subtitle_words(subs_dir):
    paths = {}
    for suffix in ("pl", "pl-orig"):
        for path in subs_dir.glob(f"*.{suffix}.json3"):
            paths[path.name.split(".")[0]] = path
    return {video_id: timed_words(path) for video_id, path in paths.items()}


def find_in_subtitles(words, phrase):
    starts = []
    for index in range(len(words) - len(phrase) + 1):
        if all(words[index + offset][0] == word for offset, word in enumerate(phrase)):
            last = words[min(index + len(phrase), len(words) - 1)][1]
            starts.append((words[index][1], max(last, words[index + len(phrase) - 1][1] + 600)))
    return starts


def candidates_for(target, subtitles, episodes):
    found = {}
    for spoken in target["spoken"]:
        phrase = words_of(spoken)
        for video_id, words in subtitles.items():
            for start, end in find_in_subtitles(words, phrase):
                found.setdefault(video_id, (spoken, start, end))
    ordered = sorted(found.items(), key=lambda item: episodes[item[0]]["date"] or "", reverse=True)
    return [{"videoId": video_id, "spoken": spoken, "startMs": start, "endMs": end} for video_id, (spoken, start, end) in ordered]


def run(command):
    return subprocess.run(command, capture_output=True, text=True, stdin=subprocess.DEVNULL)


def download_window(video_id, start_ms, end_ms, folder):
    section = f"*{start_ms / 1000:.2f}-{end_ms / 1000:.2f}"
    run([
        "uvx", "yt-dlp", "--quiet", "--no-warnings", "--js-runtimes", "node", "-f", "bestaudio",
        "--download-sections", section, "--force-keyframes-at-cuts",
        "-o", str(folder / "window.%(ext)s"), f"https://www.youtube.com/watch?v={video_id}",
    ])
    return next(folder.glob("window.*"), None)


def to_wav(source, target):
    run(["ffmpeg", "-nostdin", "-loglevel", "error", "-y", "-i", str(source), "-ar", "16000", "-ac", "1", str(target)])
    return target


def whisper_words(wav, folder, word_level):
    base = folder / ("words" if word_level else "check")
    options = ["-ml", "1", "-sow"] if word_level else []
    run(["whisper-cli", "-m", str(MODEL), "-l", "pl", *options, "-oj", "-of", str(base), "-f", str(wav)])
    path = base.with_suffix(".json")
    if not path.exists():
        return []
    segments = json.loads(path.read_text(encoding="utf-8", errors="replace"))["transcription"]
    return [(word, s["offsets"]["from"], s["offsets"]["to"]) for s in segments for word in words_of(s["text"])]


def similar(a, b):
    return SequenceMatcher(None, a, b).ratio() >= WORD_SIMILARITY


def locate(words, phrase):
    for index in range(len(words) - len(phrase) + 1):
        window = words[index:index + len(phrase)]
        if all(similar(word, expected) for (word, _, _), expected in zip(window, phrase)):
            return window[0][1], window[-1][2]
    return None


def cut_clip(source, start_ms, end_ms, target):
    duration = (end_ms - start_ms) / 1000
    filters = f"afade=t=in:d={FADE_IN},afade=t=out:st={duration - FADE_OUT:.3f}:d={FADE_OUT},loudnorm=I=-16:TP=-1.5:LRA=11"
    run([
        "ffmpeg", "-nostdin", "-loglevel", "error", "-y", "-ss", f"{start_ms / 1000:.3f}", "-t", f"{duration:.3f}",
        "-i", str(source), "-af", filters, "-ar", "44100", "-ac", "1", "-codec:a", "libmp3lame", "-q:a", "3", str(target),
    ])
    return target.exists()


def verified(clip, phrase, folder):
    heard = [word for word, _, _ in whisper_words(to_wav(clip, folder / "clip.wav"), folder, word_level=False)]
    matches = len(heard) == len(phrase) and all(similar(word, expected) for word, expected in zip(heard, phrase))
    return matches, " ".join(heard)


def refined_bounds(clip, phrase, folder):
    words = whisper_words(to_wav(clip, folder / "refine.wav"), folder, word_level=True)
    return locate(words, phrase)


def cut_and_verify(source, start, end, target_path, phrase, folder):
    if not MIN_MS <= end - start <= MAX_MS:
        return None, f"bad length {end - start} ms"
    if not cut_clip(source, start, end, target_path):
        return None, "cut failed"
    ok, heard = verified(target_path, phrase, folder)
    return ((start, end, heard), "ok") if ok else (None, f"verification heard: {heard}")


def tightened(source, start, end, target_path, phrase, folder):
    inner = refined_bounds(target_path, phrase, folder)
    if inner is None:
        return None, "phrase not heard when refining"
    return cut_and_verify(source, start + max(inner[0] - LEAD_MS, 0), start + inner[1] + TAIL_MS, target_path, phrase, folder)


def try_candidate(candidate, target_path):
    phrase = words_of(candidate["spoken"])
    window_start = max(candidate["startMs"] - WINDOW_BEFORE_MS, 0)
    with tempfile.TemporaryDirectory() as tmp:
        folder = Path(tmp)
        source = download_window(candidate["videoId"], window_start, candidate["endMs"] + WINDOW_AFTER_MS, folder)
        if source is None:
            return None, "download failed"
        located = locate(whisper_words(to_wav(source, folder / "window.wav"), folder, word_level=True), phrase)
        if located is None:
            return None, "phrase not heard in window"
        start, end = max(located[0] - LEAD_MS, 0), located[1] + TAIL_MS
        result, reason = cut_and_verify(source, start, end, target_path, phrase, folder)
        if result is None and target_path.exists():
            result, reason = tightened(source, start, end, target_path, phrase, folder)
        if result is None:
            target_path.unlink(missing_ok=True)
            return None, reason
        start, end, heard = result
        return {"startMs": window_start + start, "durationSeconds": round((end - start) / 1000, 2), "heard": heard}, "ok"


def build_clip(target, candidates, clips_dir):
    attempts = []
    for candidate in candidates[:MAX_TRIES]:
        result, reason = try_candidate(candidate, clips_dir / f"{target['slug']}.mp3")
        attempts.append({"videoId": candidate["videoId"], "result": reason})
        print(f"  {target['slug']} {candidate['videoId']}: {reason}", flush=True)
        if result:
            return {**result, "videoId": candidate["videoId"], "spoken": candidate["spoken"]}, attempts
    return None, attempts


def occurrence_counts(root):
    counts = {row["slug"]: row["count"] for row in json.loads((root / "data" / "phrases.json").read_text(encoding="utf-8"))}
    for entry in json.loads((root / "data" / "lore.json").read_text(encoding="utf-8"))["entries"]:
        counts.setdefault(entry["slug"], entry["count"])
    return counts


def with_ranks(clips):
    top = max(clip["count"] for clip in clips)
    ranked = sorted(clips, key=lambda clip: -clip["count"])
    for rank, clip in enumerate(ranked, start=1):
        clip["rank"] = rank
        clip["weight"] = round(1 + 2 * math.log(clip["count"]) / math.log(top), 2) if top > 1 else 1
    return ranked


def kept_clips(out_dir, only):
    path = out_dir / "manifest.json"
    if not only or not path.exists():
        return []
    return [clip for clip in json.loads(path.read_text(encoding="utf-8")) if clip["slug"] not in only]


def main():
    root = Path(sys.argv[1])
    only = set(sys.argv[2].split(",")) if len(sys.argv) > 2 else set()
    out_dir = root / "meta" / "soundboard"
    clips_dir = out_dir / "clips"
    clips_dir.mkdir(parents=True, exist_ok=True)
    targets = json.loads((out_dir / "targets.json").read_text(encoding="utf-8"))
    targets = [target for target in targets if not only or target["slug"] in only]
    episodes = {row["id"]: row for row in json.loads((root / "data" / "episodes.json").read_text(encoding="utf-8"))}
    subtitles = subtitle_words(root / "subs")
    counts = occurrence_counts(root)
    clips, rejected = kept_clips(out_dir, only), []
    for target in targets:
        lore_slug = target.get("loreSlug", target["slug"])
        clip, attempts = build_clip(target, candidates_for(target, subtitles, episodes), clips_dir)
        if clip:
            clips.append({**clip, "slug": target["slug"], "label": target["label"], "loreSlug": lore_slug,
                          "file": f"{target['slug']}.mp3", "count": counts.get(lore_slug, 1), "attempts": len(attempts)})
        else:
            rejected.append({"slug": target["slug"], "label": target["label"], "attempts": attempts})
    manifest = with_ranks(clips) if clips else []
    (out_dir / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=1), encoding="utf-8")
    (out_dir / "rejected.json").write_text(json.dumps(rejected, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{len(manifest)} clips, {len(rejected)} phrases rejected")


if __name__ == "__main__":
    main()
