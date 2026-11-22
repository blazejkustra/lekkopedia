import json
import re
import sys
from pathlib import Path

CHUNK_SECONDS = 25
NOISE = re.compile(r"\[(muzyka|music|śmiech|oklaski|applause|laughter)\]", re.IGNORECASE)


def pick_subtitle_file(subs_dir, video_id):
    for suffix in ("whisper", "pl-orig", "pl"):
        path = subs_dir / f"{video_id}.{suffix}.json3"
        if path.exists():
            return path
    return None


def caption_events(path):
    data = json.loads(path.read_text(encoding="utf-8"))
    for event in data.get("events", []):
        text = "".join(seg.get("utf8", "") for seg in event.get("segs", []))
        text = NOISE.sub(" ", text.replace("\n", " ")).strip()
        if text:
            yield event.get("tStartMs", 0) / 1000, text


def format_timestamp(seconds):
    seconds = int(seconds)
    hours, rest = divmod(seconds, 3600)
    minutes, secs = divmod(rest, 60)
    if hours:
        return f"{hours}:{minutes:02d}:{secs:02d}"
    return f"{minutes:02d}:{secs:02d}"


def group_into_chunks(events):
    chunks = []
    chunk_start = None
    words = []
    for start, text in events:
        if chunk_start is None:
            chunk_start = start
        elif start - chunk_start >= CHUNK_SECONDS:
            chunks.append((chunk_start, " ".join(words)))
            chunk_start = start
            words = []
        words.append(text)
    if words:
        chunks.append((chunk_start, " ".join(words)))
    return chunks


def convert(subs_dir, out_dir, video_id):
    source = pick_subtitle_file(subs_dir, video_id)
    if source is None:
        return False
    chunks = group_into_chunks(caption_events(source))
    lines = [f"[{format_timestamp(start)}] {re.sub(r' +', ' ', text)}" for start, text in chunks]
    (out_dir / f"{video_id}.txt").write_text("\n".join(lines) + "\n", encoding="utf-8")
    return True


def main():
    subs_dir, out_dir, ids_file = (Path(arg) for arg in sys.argv[1:4])
    out_dir.mkdir(exist_ok=True)
    video_ids = [line.split("|")[0] for line in ids_file.read_text().splitlines() if line]
    missing = [vid for vid in video_ids if not convert(subs_dir, out_dir, vid)]
    print(f"converted {len(video_ids) - len(missing)}, missing {len(missing)}")
    for vid in missing:
        print(f"missing {vid}")


if __name__ == "__main__":
    main()
